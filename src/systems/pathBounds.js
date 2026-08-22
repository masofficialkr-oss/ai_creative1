import * as THREE from 'three'
import { PLANET_RADIUS, SPAWN, surfacePosition } from '../config/planet'
import { sampleAlongPath } from '../utils/pathSampler'

/** 도로 중심에서 허용하는 최대 거리(월드 유닛). rim 밴드 바깥으로 못 나가게 한다. */
export const PLAY_BOUNDARY = 40

const _samples = []
const _tmp = new THREE.Vector3()
const _lateral = new THREE.Vector3()
let _builtFor = null

function ensureSamples(pathPoints) {
  if (_builtFor === pathPoints && _samples.length) return
  _builtFor = pathPoints
  _samples.length = 0
  const line = sampleAlongPath(pathPoints, 2.5)
  for (let i = 0; i < line.length; i += 1) {
    const [x, y, z] = surfacePosition(line[i].lat, line[i].lon, 0)
    _samples.push({
      index: i,
      lat: line[i].lat,
      lon: line[i].lon,
      pos: new THREE.Vector3(x, y, z),
      heading: line[i].tangentHeading,
    })
  }
}

/**
 * 플레이어 위치에서 가장 가까운 경로 샘플.
 * @returns {{ dist:number, index:number, nearest:THREE.Vector3, sample:object, count:number }}
 */
export function nearestOnPath(worldPos, pathPoints) {
  ensureSamples(pathPoints)
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < _samples.length; i += 1) {
    const d = worldPos.distanceTo(_samples[i].pos)
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  }
  return {
    dist: bestDist,
    index: best,
    nearest: _samples[best].pos,
    sample: _samples[best],
    count: _samples.length,
  }
}

/**
 * 경계를 벗어나면 경로 쪽으로 밀어 넣을 위치.
 */
export function clampToPlayable(worldPos, pathPoints, out = new THREE.Vector3()) {
  const info = nearestOnPath(worldPos, pathPoints)
  if (info.dist <= PLAY_BOUNDARY) {
    out.copy(worldPos)
    return { ...info, clamped: false, pos: out }
  }
  const up = _tmp.copy(info.nearest).normalize()
  _lateral.copy(worldPos).sub(info.nearest)
  _lateral.addScaledVector(up, -_lateral.dot(up))
  if (_lateral.lengthSq() < 1e-8) {
    out.copy(info.nearest)
  } else {
    _lateral.setLength(PLAY_BOUNDARY - 0.8)
    out.copy(info.nearest).add(_lateral)
  }
  // 표면 고도 유지
  const r = PLANET_RADIUS + 0.5
  out.normalize().multiplyScalar(r)
  return { ...info, clamped: true, pos: out }
}

const spawnWorld = new THREE.Vector3(...surfacePosition(SPAWN.lat, SPAWN.lon, SPAWN.altitude))

/**
 * 루프 끝(경로 말미 → 시작 근처)에 도달하면 스폰으로 보낸다.
 * maxIndexSeen이 경로 후반을 찍은 뒤 초반 인덱스로 돌아오면 완료로 본다.
 */
export function shouldRespawnAtSpawn(pathIndex, pathCount, maxIndexSeen) {
  if (pathCount < 8) return false
  const late = pathCount * 0.88
  const early = pathCount * 0.06
  return maxIndexSeen >= late && pathIndex <= early
}

export function spawnTranslation() {
  return { x: spawnWorld.x, y: spawnWorld.y, z: spawnWorld.z }
}

export function getSpawnVector(target = new THREE.Vector3()) {
  return target.copy(spawnWorld)
}
