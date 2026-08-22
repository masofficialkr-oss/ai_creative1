import * as THREE from 'three'
import { SPAWN, surfacePosition } from '../config/planet'

/** 플레이어 월드 위치 (useFrame 공유용, React state 아님) */
export const playerPose = {
  position: new THREE.Vector3(...surfacePosition(SPAWN.lat, SPAWN.lon, SPAWN.altitude)),
  forward: new THREE.Vector3(0, 0, 1),
}

// 헤드리스 QA 하네스(scripts/qa)가 이동·물리 동작을 확인하는 통로.
if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  window.__playerPose = playerPose
}
