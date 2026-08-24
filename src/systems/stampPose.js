import * as THREE from 'three'
import { surfaceMatrix } from '../config/planet'

/** InteractableObject 우표 앵커 — guideTarget과 동일 */
export const STAMP_LOCAL_OFFSET = new THREE.Vector3(0, 1.35, 2.4)
export const STAMP_SURFACE_ALTITUDE = 0.15

const _mat = new THREE.Matrix4()
const _pos = new THREE.Vector3()
const _quat = new THREE.Quaternion()
const _scale = new THREE.Vector3()
const _offset = new THREE.Vector3()

/**
 * 도로를 향한 우표 상호작용 월드 좌표.
 * @param {number} latDeg
 * @param {number} lonDeg
 * @param {number} heading roadFacingHeading
 * @param {THREE.Vector3} [target]
 */
export function stampInteractionWorld(latDeg, lonDeg, heading, target = new THREE.Vector3()) {
  surfaceMatrix(_mat, latDeg, lonDeg, STAMP_SURFACE_ALTITUDE, heading, 1)
  _mat.decompose(_pos, _quat, _scale)
  _offset.copy(STAMP_LOCAL_OFFSET).applyQuaternion(_quat)
  return target.copy(_pos).add(_offset)
}

/**
 * @param {number} latDeg
 * @param {number} lonDeg
 * @param {number} heading
 * @returns {[number, number, number]}
 */
export function stampInteractionArray(latDeg, lonDeg, heading) {
  const p = stampInteractionWorld(latDeg, lonDeg, heading)
  return [p.x, p.y, p.z]
}
