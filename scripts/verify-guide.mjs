/**
 * 가이드 접선 방향·HUD 각도·우표 앵커 회귀 검사.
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

try {
  assert.equal(STAMP_SURFACE_ALTITUDE, 0.15)

  const player = new THREE.Vector3(...surfacePosition(10, 0, 0.5))
  const heading = roadFacingHeading(16.5, 12, STORY_PATH)
  guideTarget.position.copy(stampInteractionWorld(16.5, 12, heading))
  guideTarget.active = true

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 420)
  const up = player.clone().normalize()
  const east = new THREE.Vector3(0, 1, 0).cross(up)
  if (east.lengthSq() < 1e-8) east.set(1, 0, 0)
  east.normalize()
  const north = up.clone().cross(east).normalize()
  const playerFwd = north.clone()

  const camPos = player.clone().addScaledVector(up, 2.2).addScaledVector(north, -4.5)
  camera.position.copy(camPos)
  camera.up.copy(up)
  camera.lookAt(player.clone().addScaledVector(up, 1.1))

  updateGuideDirection(player, camera, playerFwd)

  const toTarget = guideTarget.position.clone().sub(player)
  toTarget.addScaledVector(up, -toTarget.dot(up)).normalize()
  assert.ok(guideTarget.tangentDir.dot(toTarget) > 0.98, '접선 방향이 목표를 향해야 함')

  const camFwd = new THREE.Vector3()
  camera.getWorldDirection(camFwd)
  camFwd.addScaledVector(up, -camFwd.dot(up)).normalize()
  const camRight = camFwd.clone().cross(up).normalize()
  const expectAngle = Math.atan2(toTarget.dot(camRight), toTarget.dot(camFwd))
  assert.ok(
    Math.abs(guideTarget.hudAngle - expectAngle) < 0.05,
    `hudAngle ${guideTarget.hudAngle} vs ${expectAngle}`,
  )

  updateGuideTarget(player, camera, [], [], false, playerFwd)
  assert.equal(guideTarget.active, false)

  assert.ok(Math.abs(player.length() - (PLANET_RADIUS + 0.5)) < 0.2)

  console.log('OK  guide direction / stamp anchor')
} finally {
  await vite.close()
}
