import * as THREE from 'three'
import { PLANET_RADIUS } from '../config/planet'

/**
 * 구 표면에 붙는 띠 지오메트리.
 *
 * TubeGeometry는 닫힌 원통이므로 도로로 쓸 수 없다. 반지름만큼 플레이어를
 * 감싸버려서 화면이 통 안쪽 벽으로 가려진다. 도로는 두께가 아니라 폭을 가진
 * 띠여야 한다.
 *
 * 양쪽 가장자리를 구 중심에서 다시 정규화해 표면에 눕히므로, 곡선 구간에서도
 * 땅에서 떠오르거나 파묻히지 않는다.
 */

const _up = new THREE.Vector3()
const _tangent = new THREE.Vector3()
const _right = new THREE.Vector3()
const _inner = new THREE.Vector3()
const _outer = new THREE.Vector3()

/**
 * 경로 점들을 부드러운 곡선으로 만든 뒤 일정 간격으로 다시 뽑는다.
 *
 * @param {THREE.Vector3[]} points 표면 위 경로 점
 * @param {number} spacing 샘플 간 목표 거리(월드 유닛)
 */
function resample(points, spacing) {
  if (points.length < 2) return []
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.25)
  const count = Math.max(2, Math.ceil(curve.getLength() / spacing))
  return curve.getSpacedPoints(count)
}

/**
 * @param {THREE.Vector3[]} points 표면 위 중심선 점
 * @param {object} options
 * @param {number} options.inner 중심선 기준 안쪽 가장자리 오프셋(부호 있음)
 * @param {number} options.outer 중심선 기준 바깥쪽 가장자리 오프셋(부호 있음)
 * @param {number} options.altitude 표면에서 띄우는 높이
 * @param {number} options.spacing 길이 방향 분할 간격
 * @param {number} options.uvLength u가 1 증가하는 실제 거리(텍스처 타일링용)
 */
export function buildSurfaceRibbon(
  points,
  { inner, outer, altitude = 0.05, spacing = 2, uvLength = 8 } = {},
) {
  const line = resample(points, spacing)
  if (line.length < 2) return null

  const radius = PLANET_RADIUS + altitude
  const segments = line.length - 1
  const vertexCount = line.length * 2

  const positions = new Float32Array(vertexCount * 3)
  const normals = new Float32Array(vertexCount * 3)
  const uvs = new Float32Array(vertexCount * 2)
  const indices = new Uint32Array(segments * 6)

  let travelled = 0

  for (let i = 0; i < line.length; i += 1) {
    const p = line[i]
    _up.copy(p).normalize()

    // 접선은 이웃 점에서 구하고 표면 접평면으로 투영한다
    const prev = line[Math.max(0, i - 1)]
    const next = line[Math.min(line.length - 1, i + 1)]
    _tangent.subVectors(next, prev)
    _tangent.addScaledVector(_up, -_tangent.dot(_up))
    if (_tangent.lengthSq() < 1e-10) _tangent.set(0, 0, 1)
    _tangent.normalize()

    _right.crossVectors(_up, _tangent).normalize()

    // 가장자리를 다시 표면으로 눕힌다
    _inner.copy(p).addScaledVector(_right, inner).normalize().multiplyScalar(radius)
    _outer.copy(p).addScaledVector(_right, outer).normalize().multiplyScalar(radius)

    if (i > 0) travelled += p.distanceTo(prev)
    const u = travelled / uvLength

    const a = i * 2
    const b = a + 1
    positions[a * 3] = _inner.x
    positions[a * 3 + 1] = _inner.y
    positions[a * 3 + 2] = _inner.z
    positions[b * 3] = _outer.x
    positions[b * 3 + 1] = _outer.y
    positions[b * 3 + 2] = _outer.z

    // 표면 법선을 그대로 쓴다. 그래야 조명이 땅과 이어져 보인다.
    _inner.normalize()
    _outer.normalize()
    normals[a * 3] = _inner.x
    normals[a * 3 + 1] = _inner.y
    normals[a * 3 + 2] = _inner.z
    normals[b * 3] = _outer.x
    normals[b * 3 + 1] = _outer.y
    normals[b * 3 + 2] = _outer.z

    uvs[a * 2] = u
    uvs[a * 2 + 1] = 0
    uvs[b * 2] = u
    uvs[b * 2 + 1] = 1
  }

  // 감김은 바깥(하늘)을 향해야 한다. 뒤집히면 백페이스 컬링으로 통째로 사라진다.
  // scripts/verify-ribbon.mjs가 이 방향을 검사한다.
  for (let s = 0; s < segments; s += 1) {
    const a = s * 2
    const o = s * 6
    indices[o] = a
    indices[o + 1] = a + 2
    indices[o + 2] = a + 1
    indices[o + 3] = a + 1
    indices[o + 4] = a + 2
    indices[o + 5] = a + 3
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geometry.setIndex(new THREE.BufferAttribute(indices, 1))
  geometry.computeBoundingSphere()
  return geometry
}
