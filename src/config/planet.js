import * as THREE from 'three'

/**
 * 포트폴리오 행성 반지름
 * R=120 → 적도 일주 ≈ 754u, 목표 플레이 ~5분
 */
export const PLANET_RADIUS = 120

const _up = new THREE.Vector3()
const _fromY = new THREE.Vector3(0, 1, 0)
const _quat = new THREE.Quaternion()

/**
 * 위도/경도 → 표면 좌표 (altitude=0이면 정확히 표면)
 */
export function surfacePosition(latDeg, lonDeg, altitude = 0) {
  const lat = THREE.MathUtils.degToRad(latDeg)
  const lon = THREE.MathUtils.degToRad(lonDeg)
  const r = PLANET_RADIUS + altitude
  const x = r * Math.cos(lat) * Math.sin(lon)
  const y = r * Math.sin(lat)
  const z = r * Math.cos(lat) * Math.cos(lon)
  return [x, y, z]
}

/**
 * 표면 기립 쿼터니언
 * 표준: local +Y(0,1,0) → 표면 법선(정규화된 위치)
 * @see three.js setFromUnitVectors
 */
export function surfaceQuaternion(latDeg, lonDeg) {
  const [x, y, z] = surfacePosition(latDeg, lonDeg, 0)
  _up.set(x, y, z).normalize()
  return _quat.setFromUnitVectors(_fromY, _up).clone()
}

const _pos = new THREE.Vector3()
const _east = new THREE.Vector3()
const _north = new THREE.Vector3()
const _fwd = new THREE.Vector3()
const _right = new THREE.Vector3()
const _scale = new THREE.Vector3()
const _worldY = new THREE.Vector3(0, 1, 0)

/**
 * 표면 위 인스턴스 변환 행렬.
 *
 * local +Y를 표면 법선에, local +Z를 heading 방향(표면 접평면 안)에 맞춘다.
 * surfaceQuaternion의 최소회전만 쓰면 접평면 안에서의 방향이 위치에 따라
 * 임의로 돌아가므로 도로와 나란히 세울 수 없다.
 *
 * heading은 Player.jsx의 yaw와 같은 규약이다. 0이면 북(위도 증가 방향),
 * 양수면 동(경도 증가 방향)으로 회전한다.
 *
 * @param {THREE.Matrix4} target 결과를 담을 행렬
 */
export function surfaceMatrix(target, latDeg, lonDeg, altitude, heading, scale) {
  _pos.fromArray(surfacePosition(latDeg, lonDeg, altitude))
  _up.copy(_pos).normalize()

  _east.copy(_worldY).cross(_up)
  if (_east.lengthSq() < 1e-8) _east.set(1, 0, 0)
  _east.normalize()
  _north.copy(_up).cross(_east).normalize()

  _fwd
    .copy(_north)
    .multiplyScalar(Math.cos(heading))
    .addScaledVector(_east, Math.sin(heading))
    .normalize()
  // 오른손 좌표계: right x up = fwd
  _right.copy(_up).cross(_fwd).normalize()

  target.makeBasis(_right, _up, _fwd)
  target.scale(_scale.setScalar(scale))
  target.setPosition(_pos)
  return target
}

/** 표면 위 고정 포즈 */
export function surfacePose(latDeg, lonDeg, altitude = 0) {
  return {
    position: surfacePosition(latDeg, lonDeg, altitude),
    quaternion: surfaceQuaternion(latDeg, lonDeg),
  }
}

/** 시작점 */
export const SPAWN = { lat: 10, lon: 2, altitude: 0.95 }
