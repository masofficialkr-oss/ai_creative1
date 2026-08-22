import { useSurfacePose } from '../SurfaceGroup'

/** 로우폴리 나무 — 표면 pose 직접 고정 */
export default function Tree({ lat, lon, scale = 1 }) {
  const { position, quaternion } = useSurfacePose(lat, lon, 0)

  return (
    <group position={position} quaternion={quaternion} scale={scale}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.9, 6]} />
        <meshStandardMaterial color="#8d6e63" flatShading />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <coneGeometry args={[0.55, 1.1, 7]} />
        <meshStandardMaterial color="#43a047" flatShading />
      </mesh>
      <mesh position={[0, 1.7, 0]} castShadow>
        <coneGeometry args={[0.4, 0.85, 7]} />
        <meshStandardMaterial color="#66bb6a" flatShading />
      </mesh>
    </group>
  )
}
