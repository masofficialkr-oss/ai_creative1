/**
 * 가이드 접선 방향·카메라 시야 HUD 각도·우표 앵커 회귀 검사.
 * 사용: node scripts/verify-guide.mjs
 */
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const THREE = await vite.ssrLoadModule('three')
const { surfacePosition, PLANET_RADIUS } = await vite.ssrLoadModule('/src/config/planet.js')
const { STORY_PATH } = await vite.ssrLoadModule('/src/data/worldLayout.js')
const { roadFacingHeading } = await vite.ssrLoadModule('/src/utils/pathSampler.js')
const { stampInteractionWorld, STAMP_SURFACE_ALTITUDE } = await vite.ssrLoadModule(
  '/src/systems/stampPose.js',
)
const {
  guideTarget,
  updateGuideDirection,
  updateGuideTarget,
} = await vite.ssrLoadModule('/src/systems/guideTarget.js')

const deg = (r) => (r * 180) / Math.PI

function expectNear(actual, expected, tol, label) {
  assert.ok(
    Math.abs(actual - expected) < tol,
    `${label}: ${deg(actual).toFixed(1)}° vs ${deg(expected).toFixed(1)}°`,
  )
}

try {
  assert.equal(STAMP_SURFACE_ALTITUDE, 0.15)

  const player = new THREE.Vector3(...surfacePosition(10, 0, 0.5))
  const up = player.clone().normalize()
  const east = new THREE.Vector3(0, 1, 0).cross(up)
  if (east.lengthSq() < 1e-8) east.set(1, 0, 0)
  east.normalize()
  const north = up.clone().cross(east).normalize()
  const playerFwd = north.clone()

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 420)
  const camPos = player.clone().addScaledVector(up, 2.2).addScaledVector(north, -4.5)
  camera.position.copy(camPos)
  camera.up.copy(up)
  camera.lookAt(player.clone().addScaledVector(up, 1.1))
  camera.updateMatrixWorld(true)

  const heading = roadFacingHeading(16.5, 12, STORY_PATH)
  guideTarget.position.copy(stampInteractionWorld(16.5, 12, heading))
  guideTarget.active = true
  updateGuideDirection(player, camera, playerFwd)

  const toTarget = guideTarget.position.clone().sub(player)
  toTarget.addScaledVector(up, -toTarget.dot(up)).normalize()
  assert.ok(guideTarget.tangentDir.dot(toTarget) > 0.98, '접선 방향이 목표를 향해야 함')

  // 시야 오른쪽
  guideTarget.position.copy(player).addScaledVector(east, 25).addScaledVector(up, 1.35)
  updateGuideDirection(player, camera, playerFwd)
  expectNear(guideTarget.hudAngle, Math.PI / 2, 0.15, '우측 목표')

  // 시야 왼쪽
  guideTarget.position.copy(player).addScaledVector(east, -25).addScaledVector(up, 1.35)
  updateGuideDirection(player, camera, playerFwd)
  expectNear(guideTarget.hudAngle, -Math.PI / 2, 0.15, '좌측 목표')

  // 시야 전방(화면 위쪽 = 0)
  guideTarget.position.copy(player).addScaledVector(north, 20).addScaledVector(up, 1.35)
  updateGuideDirection(player, camera, playerFwd)
  expectNear(guideTarget.hudAngle, 0, 0.2, '전방 목표')

  // 좌측 상단 (화면에서 x<0, y>0 → 각도 음수·|각도|<90°)
  guideTarget.position
    .copy(player)
    .addScaledVector(north, 12)
    .addScaledVector(east, -14)
    .addScaledVector(up, 10)
  updateGuideDirection(player, camera, playerFwd)
  assert.ok(guideTarget.hudAngle < -0.2, `좌측 상단 각도가 음수여야 함: ${deg(guideTarget.hudAngle)}`)
  assert.ok(
    guideTarget.hudAngle > -Math.PI / 2,
    `좌측 상단은 -90°보다 위쪽: ${deg(guideTarget.hudAngle)}`,
  )

  // 카메라가 동쪽을 보면 동쪽 우표는 화면 중앙(위)
  const yawCam = new THREE.PerspectiveCamera(58, 1, 0.1, 420)
  const lookEast = east.clone()
  yawCam.position.copy(player).addScaledVector(up, 2.2).addScaledVector(lookEast, -4.5)
  yawCam.up.copy(up)
  yawCam.lookAt(player.clone().addScaledVector(up, 1.1))
  yawCam.updateMatrixWorld(true)
  guideTarget.position.copy(player).addScaledVector(east, 25).addScaledVector(up, 1.35)
  updateGuideDirection(player, yawCam, east)
  expectNear(guideTarget.hudAngle, 0, 0.25, '카메라 동향 시 동쪽 목표')

  updateGuideTarget(player, camera, [], [], false, playerFwd)
  assert.equal(guideTarget.active, false)

  assert.ok(Math.abs(player.length() - (PLANET_RADIUS + 0.5)) < 0.2)

  console.log('OK  guide camera-view HUD / stamp anchor')
} finally {
  await vite.close()
}
