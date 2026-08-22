/**
 * 소품 배치 검증.
 *
 * 1) 7종이 전부 생성되는지 (가로등/분수 누락 버그 재발 방지)
 * 2) 도로 폭(인도 반경 4.6) 안으로 침범한 소품이 없는지
 * 3) 이웃 소품끼리 실제로 파고들지 않는지
 * 4) 밀도별 총 개수와 드로우콜 그룹 수
 *
 * 소스가 확장자 없는 import를 쓰므로 Vite의 리졸버를 빌려 모듈을 읽는다.
 *
 * 사용: node scripts/verify-corridor.mjs
 */
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const { sampleStoryCorridor } = await vite.ssrLoadModule('/src/utils/pathSampler.js')
const { STORY_PATH } = await vite.ssrLoadModule('/src/data/worldLayout.js')
const { PLANET_RADIUS } = await vite.ssrLoadModule('/src/config/planet.js')

const UNITS_PER_DEGREE = (PLANET_RADIUS * Math.PI) / 180
const WALKWAY_RADIUS = 4.6

const TYPES = ['building', 'treeTall', 'tree', 'lights', 'grass', 'fountain']
const GLB_PER_TYPE = { building: 4 }

/** 위/경도 → 3D 표면 좌표 */
function toXYZ(lat, lon) {
  const a = (lat * Math.PI) / 180
  const o = (lon * Math.PI) / 180
  return [
    PLANET_RADIUS * Math.cos(a) * Math.sin(o),
    PLANET_RADIUS * Math.sin(a),
    PLANET_RADIUS * Math.cos(a) * Math.cos(o),
  ]
}

function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

/** 소품에서 도로 중심선까지의 최단 거리 (월드 유닛) */
function distanceToRoad(prop, centerline) {
  const p = toXYZ(prop.lat, prop.lon)
  let best = Infinity
  for (const c of centerline) best = Math.min(best, dist3(p, c))
  return best
}

/** 경로를 촘촘히 샘플링한 중심선 */
function buildCenterline(step = 0.08) {
  const out = []
  for (let i = 0; i < STORY_PATH.length - 1; i += 1) {
    const a = STORY_PATH[i]
    const b = STORY_PATH[i + 1]
    let dLon = b.lon - a.lon
    if (dLon > 180) dLon -= 360
    if (dLon < -180) dLon += 360
    const dLat = b.lat - a.lat
    const n = Math.max(2, Math.ceil(Math.hypot(dLat, dLon) / step))
    for (let s = 0; s <= n; s += 1) {
      const t = s / n
      out.push(toXYZ(a.lat + dLat * t, a.lon + dLon * t))
    }
  }
  return out
}

const centerline = buildCenterline()

// 경로 총 길이
let pathDeg = 0
for (let i = 0; i < STORY_PATH.length - 1; i += 1) {
  const a = STORY_PATH[i]
  const b = STORY_PATH[i + 1]
  let dLon = b.lon - a.lon
  if (dLon > 180) dLon -= 360
  if (dLon < -180) dLon += 360
  pathDeg += Math.hypot(b.lat - a.lat, dLon * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180))
}
// Player.jsx의 WALK_SPEED / RUN_SPEED와 맞춰야 의미 있는 수치가 나온다
const WALK_SPEED = 4.2
const RUN_SPEED = 7.6
const pathUnits = pathDeg * UNITS_PER_DEGREE
console.log(
  `경로 길이 ${pathDeg.toFixed(1)}deg = ${pathUnits.toFixed(0)}u | ` +
    `걷기 ${(pathUnits / WALK_SPEED / 60).toFixed(1)}분, ` +
    `달리기 ${(pathUnits / RUN_SPEED / 60).toFixed(1)}분\n`,
)

for (const density of [1, 0.75, 0.45]) {
  const props = sampleStoryCorridor(STORY_PATH, { density })

  const byType = {}
  const byBand = {}
  for (const p of props) {
    byType[p.type] = (byType[p.type] ?? 0) + 1
    byBand[p.band] = (byBand[p.band] ?? 0) + 1
  }
  const missing = TYPES.filter((t) => !byType[t])

  // 드로우콜 그룹 수 = 사용된 GLB 종류 수 (에셋마다 메시 1개)
  const groups = new Set()
  for (const p of props) groups.add(`${p.type}:${p.variant % (GLB_PER_TYPE[p.type] ?? 1)}`)

  // 도로 침범 검사: 타일 안쪽 끝이 인도 반경보다 안으로 들어오면 침범
  let intrude = 0
  let minRoadDist = Infinity
  const bandMin = {}
  for (const p of props) {
    const d = distanceToRoad(p, centerline)
    minRoadDist = Math.min(minRoadDist, d)
    bandMin[p.band] = Math.min(bandMin[p.band] ?? Infinity, d - p.scale * 0.5)
    if (d - p.scale * 0.5 < WALKWAY_RADIUS) intrude += 1
  }

  // 이웃 겹침 검사: 두 소품 중심거리 < (반폭 합) * 0.9 이면 파고든 것으로 본다
  const xyz = props.map((p) => ({ p, v: toXYZ(p.lat, p.lon) }))
  let overlap = 0
  let worst = 0
  for (let i = 0; i < xyz.length; i += 1) {
    for (let j = i + 1; j < xyz.length; j += 1) {
      const d = dist3(xyz[i].v, xyz[j].v)
      const limit = (xyz[i].p.scale + xyz[j].p.scale) * 0.5 * 0.9
      if (d < limit) {
        overlap += 1
        worst = Math.max(worst, limit - d)
      }
    }
  }

  console.log(`--- density=${density} ---`)
  console.log(`총 ${props.length}개 / 드로우콜 그룹 ${groups.size}개`)
  console.log(`밴드별`, byBand)
  console.log(`종류별`, byType)
  console.log(missing.length ? `  !! 누락: ${missing.join(', ')}` : `  OK ${TYPES.length}종 전부 생성`)
  console.log(
    `도로 중심 최근접 ${minRoadDist.toFixed(2)}u / 인도(${WALKWAY_RADIUS}) 침범 ${intrude}개`,
  )
  console.log(
    `밴드별 타일 안쪽 끝 여유`,
    Object.fromEntries(Object.entries(bandMin).map(([k, v]) => [k, Number(v.toFixed(2))])),
  )
  console.log(`겹침 쌍 ${overlap}개 (최대 침투 ${worst.toFixed(2)}u)\n`)
}

await vite.close()
