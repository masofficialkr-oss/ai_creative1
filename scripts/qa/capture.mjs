/**
 * 헤드리스 브라우저 시각 검증.
 *
 * 사람이 보기 전에 실제 화면을 캡처하고, 콘솔 오류와 렌더 지표를 수집한다.
 * 흰 화면·크래시·조작 불가 같은 완성도 결함을 사람 없이 잡는 것이 목적이다.
 * (EVALUATION.md 2.2 — 결함 하나의 감점이 기능 하나의 가점보다 크다)
 *
 * WebGL은 SwiftShader 소프트웨어 렌더링으로 돌아간다. 따라서 FPS 수치는
 * 실제 기기 성능이 아니다. 드로우콜·삼각형 수·화면 내용만 유효하다.
 *
 * 사용: npm run qa
 */
import { chromium } from 'playwright'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

const URL = process.env.QA_URL ?? 'http://localhost:5173/'
const OUT = resolve('docs/qa')
const VIEWPORT = { width: 1280, height: 720 }

/** 캡처 시나리오. 심사위원이 처음 30초 안에 보게 되는 화면들. */
const SHOTS = [
  { id: '01-boot', label: '첫 진입 화면' },
  { id: '02-spawn', label: '시작 직후 기본 시점' },
  { id: '03-forward', label: '전진 3초' },
  { id: '04-look-up', label: '시점 위로 (건물 높이 확인)' },
  { id: '05-look-side', label: '시점 좌측 (도로 단면 확인)' },
  { id: '06-sprint', label: '달리기 6초 후 원경' },
]

const logs = []
const errors = []

/**
 * 스크린샷이 사실상 단색인지 검사한다.
 * 흰 화면·검은 화면은 콘솔 오류 없이도 발생하므로 픽셀로 확인해야 한다.
 */
async function analyzePixels(page, buffer) {
  const base64 = buffer.toString('base64')
  return page.evaluate(async (b64) => {
    const img = new Image()
    await new Promise((res, rej) => {
      img.onload = res
      img.onerror = rej
      img.src = `data:image/png;base64,${b64}`
    })
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const { data } = ctx.getImageData(0, 0, c.width, c.height)

    let sum = 0
    let sumSq = 0
    const unique = new Set()
    const n = data.length / 4
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      sum += lum
      sumSq += lum * lum
      // 16단계로 양자화해 대략적인 색 다양성을 센다
      unique.add(((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4))
    }
    const mean = sum / n
    return {
      meanLuminance: Math.round(mean * 10) / 10,
      stdDev: Math.round(Math.sqrt(sumSq / n - mean * mean) * 10) / 10,
      colorBuckets: unique.size,
    }
  }, base64)
}

async function shoot(page, id, label) {
  const buffer = await page.screenshot({ path: resolve(OUT, `${id}.png`) })
  const stats = await analyzePixels(page, buffer)
  const blank = stats.stdDev < 3 || stats.colorBuckets < 8
  console.log(
    `  ${blank ? 'BLANK?' : 'OK    '} ${id.padEnd(14)} ${label.padEnd(26)} ` +
      `밝기 ${String(stats.meanLuminance).padStart(6)} 편차 ${String(stats.stdDev).padStart(6)} ` +
      `색 ${stats.colorBuckets}`,
  )
  if (blank) errors.push(`${id}: 화면이 거의 단색이다 (편차 ${stats.stdDev}, 색 ${stats.colorBuckets})`)
  return stats
}

const readPerf = (page) =>
  page.evaluate(() => (window.__perfStats ? { ...window.__perfStats } : null))

const readPos = (page) =>
  page.evaluate(() => {
    const p = window.__playerPose?.position
    return p ? { x: p.x, y: p.y, z: p.z, r: Math.hypot(p.x, p.y, p.z) } : null
  })

const distance = (a, b) => (a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : null)

await mkdir(OUT, { recursive: true })
// 스크린샷·report.json만 갱신. persona/full-cycle 리포트는 유지한다.
for (const name of [
  '01-boot.png',
  '02-spawn.png',
  '03-forward.png',
  '04-look-up.png',
  '05-look-side.png',
  '06-sprint.png',
  'report.json',
]) {
  await rm(resolve(OUT, name), { force: true }).catch(() => {})
}

const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ],
})
const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 })

page.on('console', (msg) => {
  const entry = { type: msg.type(), text: msg.text() }
  logs.push(entry)
  if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
})
page.on('pageerror', (err) => {
  // 헤드리스에서 흔한 포인터락 제스처 오류는 결함이 아니다
  if (/Pointer Lock|user gesture/i.test(err.message)) {
    warnings.push(`pageerror(무시): ${err.message}`)
    return
  }
  errors.push(`pageerror: ${err.message}`)
})
// 헤드리스에는 오디오 출력 장치가 없어 사운드 요청이 중단된다. 실제 결함이 아니다.
const warnings = []
page.on('requestfailed', (req) => {
  const path = req.url().replace(URL, '/')
  const msg = `요청 실패: ${path} (${req.failure()?.errorText})`
  if (/\.(ogg|mp3|wav)$/.test(path)) warnings.push(`${msg} — 헤드리스 오디오 없음`)
  else errors.push(msg)
})

console.log(`\n${URL} 접속`)
await page.goto(URL, { waitUntil: 'load', timeout: 60000 })

// WebGL 컨텍스트 확인
const glInfo = await page.evaluate(() => {
  const c = document.createElement('canvas')
  const gl = c.getContext('webgl2') ?? c.getContext('webgl')
  if (!gl) return null
  const dbg = gl.getExtension('WEBGL_debug_renderer_info')
  return {
    version: gl.getParameter(gl.VERSION),
    renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown',
  }
})
console.log(`WebGL: ${glInfo ? `${glInfo.version} / ${glInfo.renderer}` : '사용 불가'}\n`)
if (!glInfo) errors.push('WebGL 컨텍스트를 만들 수 없다')

console.log('캡처')
await page.waitForTimeout(2500)
await shoot(page, SHOTS[0].id, SHOTS[0].label)

// 시작 버튼이 활성화될 때까지 기다린다 (월드 로딩 완료 신호).
// 문구가 아니라 testid로 찾는다. 카피가 바뀌어도 테스트가 깨지지 않아야 한다.
const cta = page.getByTestId('start-cta')
const bootStart = Date.now()
try {
  await cta.waitFor({ state: 'visible', timeout: 15000 })
  await cta.and(page.locator(':not([disabled])')).waitFor({ timeout: 60000 })
} catch {
  errors.push('시작 버튼이 활성화되지 않았다 (월드 로딩 실패 가능)')
}
const loadMs = Date.now() - bootStart
console.log(`  월드 준비 ${(loadMs / 1000).toFixed(1)}초`)

const startedBeforeClick = await page.evaluate(
  () => !document.querySelector('[data-testid="start-cta"]'),
)
if (!startedBeforeClick) {
  // Playwright click가 헤드리스에서 user-gesture로 안 잡히는 경우가 있어 DOM click을 병행한다
  await page.evaluate(() => {
    const b = document.querySelector('[data-testid="start-cta"]')
    if (b && !b.disabled) b.click()
  })
  const started = await page
    .waitForFunction(() => !document.querySelector('[data-testid="start-cta"]'), { timeout: 5000 })
    .then(() => true)
    .catch(() => false)
  if (!started) errors.push('시작 버튼 클릭 실패')
}
// 목표 안내 팝업을 닫아야 이동·가이드 QA가 진행된다
const briefClose = page.getByTestId('mission-brief-close')
try {
  await briefClose.waitFor({ state: 'visible', timeout: 8000 })
  await page.evaluate(() => {
    const b = document.querySelector('[data-testid="mission-brief-close"]')
    if (b) b.click()
  })
  await page
    .waitForFunction(() => !document.querySelector('[data-testid="mission-brief-close"]'), {
      timeout: 5000,
    })
    .catch(() => errors.push('목표 안내 팝업이 닫히지 않았다'))
} catch {
  errors.push('목표 안내 팝업이 나타나지 않았다')
}
await page.waitForTimeout(2000)
await shoot(page, SHOTS[1].id, SHOTS[1].label)

// 포인터 락이 실제로 걸리는지 — 전시 환경에서 가장 흔한 조작 불가 원인
const locked = await page.evaluate(() => document.pointerLockElement !== null)
console.log(`  포인터 락: ${locked ? '걸림' : '걸리지 않음'}`)
if (!locked) {
  // 헤드리스는 user gesture 체인 없이 pointer lock을 거부한다. 실기기에서는 클릭 시작으로 걸린다.
  warnings.push('포인터 락이 걸리지 않았다 (헤드리스 한계 가능 — 실기기에서 확인)')
}

const tray = await page.locator('aside[aria-label="실적 수집함"]').count()
console.log(`  수집함 UI: ${tray ? '있음' : '없음'}`)
if (!tray) errors.push('우측 실적 수집함이 렌더되지 않았다')
const countText = tray
  ? await page.locator('aside[aria-label="실적 수집함"]').innerText()
  : ''
if (tray && !/\b0\s*\/\s*9\b/.test(countText.replace(/\s+/g, ''))) {
  // 숫자만 표시: 0과 9가 각각 보이면 통과
  const hasZero = countText.includes('0')
  const hasNine = countText.includes('9')
  if (!(hasZero && hasNine)) errors.push(`수집함 카운트가 0/9 형태가 아니다: "${countText.replace(/\n/g, ' ')}"`)
}

// 전진. 실제로 움직였는지 좌표로 확인한다 (입력·물리가 죽어 있으면 여기서 걸린다)
const posBefore = await readPos(page)
await page.evaluate(() => {
  window.__walkCamLagMax = 0
  window.__walkCamJitterMax = 0
})
await page.keyboard.down('KeyW')
await page.waitForTimeout(700)
await page.evaluate(() => {
  window.__walkCamLagMax = 0
  window.__walkCamJitterMax = 0
  if (window.__prevCamPos && window.__smoothedCamPos) {
    window.__prevCamPos.copy(window.__smoothedCamPos)
  }
})
await page.waitForTimeout(2300)
await page.keyboard.up('KeyW')
const walkCam = await page.evaluate(() => ({
  lagMax: window.__walkCamLagMax ?? null,
  jitterMax: window.__walkCamJitterMax ?? null,
}))
const posAfter = await readPos(page)
await shoot(page, SHOTS[2].id, SHOTS[2].label)
const perfWalk = await readPerf(page)

const walked = distance(posBefore, posAfter)
console.log(
  `  W 3초 이동거리 ${walked === null ? '측정 불가' : `${walked.toFixed(1)}u`}` +
    ` (기대 약 ${(4.2 * 3).toFixed(0)}u)`,
)
if (walked === null) errors.push('window.__playerPose를 읽을 수 없다')
// SwiftShader는 물리 스텝이 벽시계를 못 따라가 이동거리가 짧다. 완전 정지(1u 미만)만 결함으로 본다.
else if (walked < 1) errors.push(`W를 3초 눌렀는데 ${walked.toFixed(1)}u만 이동했다. 조작 불가 상태다`)
else if (walked < 4) warnings.push(`W 3초 이동 ${walked.toFixed(1)}u (SwiftShader에서 물리 지연 가능, 실기기 재확인)`)

if (walkCam.lagMax != null) {
  console.log(
    `  걷기 카메라 lagMax ${walkCam.lagMax.toFixed(3)} jitterMax ${(walkCam.jitterMax ?? 0).toFixed(3)}`,
  )
  if (walkCam.lagMax > 1.2) {
    errors.push(`걷기 카메라 지연 과다 lagMax=${walkCam.lagMax.toFixed(3)} (흔들림 원인)`)
  } else if ((walkCam.jitterMax ?? 0) > 0.55) {
    warnings.push(
      `걷기 카메라 프레임 지터 ${walkCam.jitterMax.toFixed(3)} (헤드리스 스파이크 가능 — 실기 확인)`,
    )
  }
}

// 지면에 붙어 있는지 — 뚫고 떨어지거나 떠 있으면 여기서 걸린다
if (posAfter) {
  const surfaceGap = posAfter.r - 120
  console.log(`  지면 위 높이 ${surfaceGap.toFixed(2)}u (콜라이더 반경 0.45 기준)`)
  if (surfaceGap < 0.1) errors.push(`플레이어가 지면 아래로 내려갔다 (높이 ${surfaceGap.toFixed(2)}u)`)
  if (surfaceGap > 2) errors.push(`플레이어가 공중에 떠 있다 (높이 ${surfaceGap.toFixed(2)}u)`)
}

// 시점 위로
await page.mouse.move(640, 360)
for (let i = 0; i < 20; i += 1) await page.mouse.move(640, 360 - i * 8)
await page.waitForTimeout(800)
await shoot(page, SHOTS[3].id, SHOTS[3].label)

// 시점 좌측
for (let i = 0; i < 30; i += 1) await page.mouse.move(640 - i * 8, 200)
await page.waitForTimeout(800)
await shoot(page, SHOTS[4].id, SHOTS[4].label)

// 달리기
await page.keyboard.down('ShiftLeft')
await page.keyboard.down('KeyW')
await page.waitForTimeout(6000)
await page.keyboard.up('KeyW')
await page.keyboard.up('ShiftLeft')
await shoot(page, SHOTS[5].id, SHOTS[5].label)

const perf = (await readPerf(page)) ?? perfWalk
console.log('\n렌더 지표 (SwiftShader이므로 FPS는 무의미)')
if (perf) {
  console.log(`  드로우콜   ${perf.calls}   (예산 100 이하)`)
  console.log(`  삼각형     ${perf.triangles.toLocaleString()}   (예산 100만 이하)`)
  console.log(`  지오메트리 ${perf.geometries}`)
  console.log(`  텍스처     ${perf.textures}`)
  console.log(`  셰이더     ${perf.programs}`)
  if (perf.calls > 100) errors.push(`드로우콜 ${perf.calls}개로 예산 100 초과`)
  if (perf.triangles > 1_000_000) errors.push(`삼각형 ${perf.triangles}개로 예산 100만 초과`)
} else {
  errors.push('window.__perfStats를 읽을 수 없다 (dev 서버가 아닐 수 있음)')
}

const report = {
  실행시각: new Date().toISOString(),
  주소: URL,
  webgl: glInfo,
  월드준비초: Math.round(loadMs / 100) / 10,
  포인터락: locked,
  렌더지표: perf,
  걷기이동거리: walked,
  최종위치: await readPos(page),
  결함: errors,
  경고: warnings,
  콘솔로그: logs,
}
await writeFile(resolve(OUT, 'report.json'), JSON.stringify(report, null, 2), 'utf8')

console.log(`\n${errors.length === 0 ? '결함 없음' : `결함 ${errors.length}건`}`)
errors.forEach((e) => console.log(`  - ${e}`))
if (warnings.length) {
  console.log(`경고 ${warnings.length}건 (환경 한계)`)
  warnings.forEach((w) => console.log(`  - ${w}`))
}
console.log(`\n스크린샷과 리포트: docs/qa/`)

await browser.close()
process.exit(errors.length === 0 ? 0 : 1)
