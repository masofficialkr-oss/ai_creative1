/**
 * 도로 띠 검증.
 *
 * 띠가 구 표면 위로 올라와 있는지, 스폰 지점을 실제로 덮는지 확인한다.
 * sphereGeometry는 다면체 근사라 정점 사이에서 반지름이 R보다 작아진다.
 * 띠가 그 아래로 들어가면 땅에 파묻혀 보이지 않는다.
 *
 * 사용: node scripts/verify-ribbon.mjs
 */
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const THREE = await vite.ssrLoadModule('three')
const { buildSurfaceRibbon } = await vite.ssrLoadModule('/src/utils/surfaceRibbon.js')
const { pathWorldPoints, ROAD_RADIUS, WALKWAY_RADIUS } = await vite.ssrLoadModule(
  '/src/utils/pathSampler.js',
)
const { PLANET_RADIUS, SPAWN, surfacePosition } = await vite.ssrLoadModule('/src/config/planet.js')
const { STORY_PATH } = await vite.ssrLoadModule('/src/data/worldLayout.js')

// Map.jsx의 sphereGeometry(PLANET_RADIUS, 128, 96) 기준 최악의 함몰
const WIDTH_SEG = 128
const HEIGHT_SEG = 96
const maxStep = Math.max((2 * Math.PI) / WIDTH_SEG, Math.PI / HEIGHT_SEG)
const SPHERE_MIN_RADIUS = PLANET_RADIUS * Math.cos(maxStep / 2)

console.log(`구 표면 최소 반지름 ${SPHERE_MIN_RADIUS.toFixed(4)} (분할 ${WIDTH_SEG}x${HEIGHT_SEG})`)
console.log(`즉 띠의 모든 지점이 이 값보다 커야 보인다\n`)

const center = pathWorldPoints(STORY_PATH, 0)
const spawn = new THREE.Vector3(...surfacePosition(SPAWN.lat, SPAWN.lon, 0))

const CASES = [
  { name: '차도', inner: -ROAD_RADIUS, outer: ROAD_RADIUS, altitude: 0.05 },
  { name: '인도(좌)', inner: ROAD_RADIUS, outer: WALKWAY_RADIUS, altitude: 0.14 },
  { name: '중앙선', inner: -0.14, outer: 0.14, altitude: 0.08 },
]

let failures = 0

for (const c of CASES) {
  const geo = buildSurfaceRibbon(center, c)
  if (!geo) {
    console.log(`${c.name}: 지오메트리 생성 실패`)
    failures += 1
    continue
  }

  const pos = geo.getAttribute('position')
  const v = new THREE.Vector3()

  let minR = Infinity
  let maxR = -Infinity
  let nearestToSpawn = Infinity

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i)
    const r = v.length()
    if (r < minR) minR = r
    if (r > maxR) maxR = r
    const d = v.distanceTo(spawn)
    if (d < nearestToSpawn) nearestToSpawn = d
  }

  // 면 감김 방향. 바깥(하늘)을 향해야 위에서 보인다.
  // 뒤집혀 있으면 백페이스 컬링에 걸려 지오메트리가 정상인데도 안 보인다.
  const idx = geo.getIndex()
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c2 = new THREE.Vector3()
  const ab = new THREE.Vector3()
  const ac = new THREE.Vector3()
  const faceNormal = new THREE.Vector3()
  let outward = 0
  let inward = 0

  for (let t = 0; t < idx.count; t += 3) {
    a.fromBufferAttribute(pos, idx.getX(t))
    b.fromBufferAttribute(pos, idx.getX(t + 1))
    c2.fromBufferAttribute(pos, idx.getX(t + 2))
    ab.subVectors(b, a)
    ac.subVectors(c2, a)
    faceNormal.crossVectors(ab, ac)
    // 삼각형 중심의 바깥 방향과 비교
    const dot = faceNormal.dot(a)
    if (dot > 0) outward += 1
    else inward += 1
  }

  const windingOk = inward === 0
  if (!windingOk) {
    failures += 1
    console.log(
      `     !! 면 ${inward}/${outward + inward}개가 안쪽을 향한다. ` +
        `백페이스 컬링으로 위에서 안 보인다`,
    )
  }

  // 사각형 내부 함몰: 폭 방향 현의 새그
  const width = Math.abs(c.outer - c.inner)
  const sag = minR * (1 - Math.cos(width / 2 / minR))
  const worstR = minR - sag
  const clearance = worstR - SPHERE_MIN_RADIUS
  const visible = clearance > 0.01

  if (!visible) failures += 1
  console.log(
    `${visible && windingOk ? 'OK  ' : 'FAIL'} ${c.name.padEnd(9)} ` +
      `정점반지름 ${minR.toFixed(3)}~${maxR.toFixed(3)} / ` +
      `면중앙 최저 ${worstR.toFixed(4)} / 여유 ${clearance.toFixed(4)} / ` +
      `정점수 ${pos.count} / 스폰까지 ${nearestToSpawn.toFixed(2)}u / ` +
      `감김 ${windingOk ? '정상' : '뒤집힘'}`,
  )
  if (nearestToSpawn > 4) {
    console.log(`     !! 스폰 지점에서 ${nearestToSpawn.toFixed(1)}u 떨어져 있다`)
    failures += 1
  }
}

console.log(failures === 0 ? '\n전부 통과' : `\n${failures}건 실패`)
await vite.close()
process.exit(failures === 0 ? 0 : 1)
