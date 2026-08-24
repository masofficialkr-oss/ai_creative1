/**
 * 전체 클리어 사이클: 힌트 도달 + 엔딩 UI 분기.
 * 사용: QA_URL=http://127.0.0.1:5173/ node scripts/qa/check-full-cycle.mjs
 */
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const URL = process.env.QA_URL ?? 'http://127.0.0.1:5173/'
const OUT = resolve('docs/qa')

const report = {
  url: URL,
  defects: [],
  warnings: [],
  hints: [],
  endings: [],
  pass: false,
}

async function startGame(page) {
  const cta = page.getByTestId('start-cta')
  await cta.waitFor({ state: 'visible', timeout: 20000 })
  await cta.and(page.locator(':not([disabled])')).waitFor({ timeout: 60000 })
  await page.evaluate(() => {
    const b = document.querySelector('[data-testid="start-cta"]')
    if (b && !b.disabled) b.click()
  })
  await page.waitForFunction(() => !document.querySelector('[data-testid="start-cta"]'), {
    timeout: 8000,
  })
  await page.waitForSelector('[data-testid="mission-brief-close"]', { timeout: 8000 })
  await page.evaluate(() => {
    document.querySelector('[data-testid="mission-brief-close"]')?.click()
  })
  await page.waitForFunction(() => !document.querySelector('[data-testid="mission-brief-close"]'), {
    timeout: 5000,
  })
  await page.waitForTimeout(600)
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
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('pageerror', (e) => {
  if (/Pointer Lock|user gesture/i.test(e.message)) return
  report.defects.push(`pageerror: ${e.message}`)
})

console.log(`전체 사이클 QA → ${URL}`)
await page.goto(URL, { waitUntil: 'load', timeout: 90000 })
await page.waitForTimeout(1500)
await startGame(page)

await page.waitForFunction(() => !!window.__qa?.forceEnding, { timeout: 15000 })

const hints = await page.evaluate(() => window.__qa.hintReachability())
report.hints = hints
const unreachable = hints.filter((h) => !h.reachable)
if (unreachable.length) {
  report.defects.push(
    `외곽 힌트 도달 불가: ${unreachable.map((h) => `${h.id}(${h.pathDist}u)`).join(', ')}`,
  )
} else {
  console.log('  힌트 도달: 전부 PLAY_BOUNDARY 이내')
  for (const h of hints) console.log(`    ${h.id}  ${h.pathDist}u`)
}

const cases = [
  { hints: 2, expect: 'path', label: '필수만(힌트2)' },
  { hints: 3, expect: 'curious', label: '힌트3+' },
  { hints: 5, expect: 'deep', label: '힌트전부' },
]

for (const c of cases) {
  const result = await page.evaluate((opts) => window.__qa.forceEnding(opts), {
    hints: c.hints,
    minigameScore: c.hints === 5 ? 60 : 0,
  })
  await page.waitForTimeout(200)
  const visible = await page.getByTestId('ending-dismiss').isVisible().catch(() => false)
  const row = {
    ...c,
    ...result,
    uiVisible: visible,
  }
  report.endings.push(row)
  console.log(
    `  엔딩 ${c.label}: branch=${result.branch} ui=${visible ? 'ON' : 'OFF'} title=${result.title}`,
  )
  if (!result.showEnding || !visible) {
    report.defects.push(`${c.label}: 엔딩 UI 미표시`)
  }
  if (result.branch !== c.expect) {
    report.defects.push(`${c.label}: branch=${result.branch} (기대 ${c.expect})`)
  }
  if (visible) {
    await page.getByTestId('ending-dismiss').click()
    await page.waitForTimeout(200)
  }
}

report.pass = report.defects.length === 0
await mkdir(OUT, { recursive: true })
await writeFile(resolve(OUT, 'full-cycle-report.json'), JSON.stringify(report, null, 2))

const md = [
  '# 전체 사이클 QA',
  '',
  `- 결과: **${report.pass ? 'PASS' : 'FAIL'}**`,
  `- 시각: ${new Date().toISOString()}`,
  '',
  '## 힌트 도달',
  ...hints.map((h) => `- ${h.reachable ? 'OK' : 'FAIL'} \`${h.id}\` pathDist=${h.pathDist}u`),
  '',
  '## 엔딩 분기',
  ...report.endings.map(
    (e) =>
      `- ${e.label}: branch=\`${e.branch}\` ui=${e.uiVisible ? '표시' : '없음'} — ${e.title ?? ''}`,
  ),
  '',
  report.defects.length
    ? `## 결함\n${report.defects.map((d) => `- ${d}`).join('\n')}`
    : '## 결함\n없음',
  '',
].join('\n')
await writeFile(resolve(OUT, 'full-cycle-report.md'), md)

console.log(report.pass ? '\n전체 사이클 PASS' : `\nFAIL\n${report.defects.join('\n')}`)
await browser.close()
process.exit(report.pass ? 0 : 1)
