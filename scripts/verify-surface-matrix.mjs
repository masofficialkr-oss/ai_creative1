/**
 * surfaceMatrix 검증.
 *
 * 인스턴싱은 눈으로 보기 전에는 틀린 걸 알기 어렵다. 세 가지를 확인한다.
 *   1) local +Y가 표면 법선과 일치 → 소품이 기울지 않고 서 있다
 *   2) local +Z가 heading 방향과 일치 → 도로와 나란히 정렬된다
 *   3) 행렬식 > 0 → 좌우 반전(거울상)이 아니다
 *
 * 사용: node scripts/verify-surface-matrix.mjs
 */
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const THREE = await vite.ssrLoadModule('three')
const { surfaceMatrix, PLANET_RADIUS } = await vite.ssrLoadModule('/src/config/planet.js')

const CASES = [
  { lat: 0, lon: 0, heading: 0 },
  { lat: 10, lon: 2, heading: 0 },
  { lat: 10, lon: 2, heading: Math.PI / 2 },
  { lat: -35, lon: 128, heading: 1.2 },
  { lat: 17, lon: -74, heading: -2.5 },
  { lat: 89.9, lon: 40, heading: 0.4 },
]

const up = new THREE.Vector3()
const north = new THREE.Vector3()
const east = new THREE.Vector3()
const expected = new THREE.Vector3()
const axisX = new THREE.Vector3()
const axisY = new THREE.Vector3()
const axisZ = new THREE.Vector3()
const pos = new THREE.Vector3()

let failures = 0
const round = (n) => Math.round(n * 10000) / 10000

for (const { lat, lon, heading } of CASES) {
  const m = surfaceMatrix(new THREE.Matrix4(), lat, lon, 0, heading, 6.6)

  m.extractBasis(axisX, axisY, axisZ)
  pos.setFromMatrixPosition(m)

  // 기대하는 표면 프레임
  up.copy(pos).normalize()
  east.set(0, 1, 0).cross(up)
  if (east.lengthSq() < 1e-8) east.set(1, 0, 0)
  east.normalize()
  north.copy(up).cross(east).normalize()
  expected.copy(north).multiplyScalar(Math.cos(heading)).addScaledVector(east, Math.sin(heading))

  const yDot = axisY.clone().normalize().dot(up)
  const zDot = axisZ.clone().normalize().dot(expected)
  const det = m.determinant()
  const radius = pos.length()
  const scaleY = axisY.length()

  const ok =
    Math.abs(yDot - 1) < 1e-6 &&
    Math.abs(zDot - 1) < 1e-6 &&
    det > 0 &&
    Math.abs(radius - PLANET_RADIUS) < 1e-6 &&
    Math.abs(scaleY - 6.6) < 1e-6

  if (!ok) failures += 1
  console.log(
    `${ok ? 'OK  ' : 'FAIL'} lat=${String(lat).padStart(6)} lon=${String(lon).padStart(5)} ` +
      `heading=${round(heading).toString().padStart(7)} | ` +
      `기립 ${round(yDot)} 정렬 ${round(zDot)} 반전없음 ${det > 0} ` +
      `반지름 ${round(radius)} 스케일 ${round(scaleY)}`,
  )
}

// 같은 도로 구간의 인접 소품이 서로 같은 방향을 보는지 (줄이 맞는지)
const a = surfaceMatrix(new THREE.Matrix4(), 10, 2.0, 0, 0.5, 1)
const b = surfaceMatrix(new THREE.Matrix4(), 10, 2.05, 0, 0.5, 1)
a.extractBasis(axisX, axisY, axisZ)
const fwdA = axisZ.clone()
b.extractBasis(axisX, axisY, axisZ)
const angle = THREE.MathUtils.radToDeg(fwdA.angleTo(axisZ))
const lineOk = angle < 1
if (!lineOk) failures += 1
console.log(
  `${lineOk ? 'OK  ' : 'FAIL'} 인접 소품 방향 편차 ${round(angle)}도 (1도 미만이어야 줄이 맞음)`,
)

console.log(failures === 0 ? '\n전부 통과' : `\n${failures}건 실패`)
await vite.close()
process.exit(failures === 0 ? 0 : 1)
