import { useMemo } from 'react'
import * as THREE from 'three'
import { surfaceMatrix, surfacePose } from '../../config/planet'

/**
 * 행성 표면 고정 배치.
 * heading이 있으면 도로 정면 정렬용 surfaceMatrix를 쓴다.
 */
export default function SurfaceObject({ lat, lon, altitude = 0, heading = null, children }) {
  const pose = useMemo(() => {
    if (heading == null) return surfacePose(lat, lon, altitude)
    const m = surfaceMatrix(new THREE.Matrix4(), lat, lon, altitude, heading, 1)
    const position = new THREE.Vector3()
    const quaternion = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    m.decompose(position, quaternion, scale)
    return {
      position: [position.x, position.y, position.z],
      quaternion,
    }
  }, [lat, lon, altitude, heading])

  return (
    <group position={pose.position} quaternion={pose.quaternion}>
      {children}
    </group>
  )
}

export function useSurfacePose(lat, lon, altitude = 0) {
  return useMemo(() => surfacePose(lat, lon, altitude), [lat, lon, altitude])
}
