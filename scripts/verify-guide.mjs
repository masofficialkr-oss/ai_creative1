/**
 * 가이드 접선 방향·HUD 각도·우표 고도 회귀 검사.
 * 사용: node scripts/verify-guide.mjs
 */
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const THREE = await vite.ssrLoadModule('three')
const { surfacePosition, PLANET_RADIUS } = await vite.ssrLoadModule('/src/config/planet.js')
const {
  GUIDE_MAIL_ALTITUDE,
  guideTarget,
  updateGuideDirection,
  updateGuideTarget,
} = await vite.ssrLoadModule('/src/systems/guideTarget.js')

try {
  assert.equal(GUIDE_MAIL_ALTITUDE, 0.15, 'mail 고도는 InteractableObject(0.15)와 같아야 함')

  const player = new THREE.Vector3(...surfacePosition(10, 0, 0.5))
  const targetPose = surfacePosition(10, 8, GUIDE_MAIL_ALTITUDE)
  guideTarget.position.fromArray(targetPose)
  guideTarget.active = true

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 420)
  const up = player.clone().normalize()
  const east = new THREE.Vector3(0, 1, 0).cross(up)
  if (east.lengthSq() < 1e-8) east.set(1, 0, 0)
  east.normalize()
  const north = up.clone().cross(east).normalize()

  const camPos = player.clone().addScaledVector(up, 2.2).addScaledVector(north, -4.5)
  camera.position.copy(camPos)
  camera.up.copy(up)
  camera.lookAt(player.clone().addScaledVector(up, 1.1))

  updateGuideDirection(player, camera, north)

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

  assert.ok(guideTarget.hudAngle > 0.2, `동쪽 목표는 오른쪽(+): got ${guideTarget.hudAngle}`)

  const frontPose = player.clone().addScaledVector(camFwd, 20)
  guideTarget.position.copy(frontPose)
  updateGuideDirection(player, camera, north)
  assert.ok(Math.abs(guideTarget.hudAngle) < 0.12, `정면 hudAngle≈0 got ${guideTarget.hudAngle}`)

  updateGuideTarget(player, camera, [], [], false, north)
  assert.equal(guideTarget.active, false)

  assert.ok(Math.abs(player.length() - (PLANET_RADIUS + 0.5)) < 0.2)

  console.log('OK  guide direction / mail altitude')
} finally {
  await vite.close()
}
