import { useSurfacePose } from '../SurfaceGroup'

/** 분수대 — 표면 고정 */
export default function Fountain({ lat, lon }) {
  const { position, quaternion } = useSurfacePose(lat, lon, 0)

  return (
    <group position={position} quaternion={quaternion}>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[1.4, 1.5, 0.24, 12]} />
        <meshStandardMaterial color="#90a4ae" flatShading />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 0.2, 12]} />
        <meshStandardMaterial color="#4fc3f7" flatShading transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.7, 8]} />
        <meshStandardMaterial color="#b0bec5" flatShading />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.35, 10, 10]} />
        <meshStandardMaterial color="#81d4fa" flatShading />
      </mesh>
    </group>
  )
}
