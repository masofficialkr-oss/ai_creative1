/**
 * 저폴리 아케이드 캐비닛 — 핑크 박스 대신 미니게임 스테이션 실루엣.
 */
export default function ArcadeCabinet({ accent = '#ff6bcb' }) {
  return (
    <group>
      <mesh position={[0, 1.05, 0]} castShadow={false}>
        <boxGeometry args={[1.15, 2.1, 0.85]} />
        <meshStandardMaterial color="#2d3436" flatShading />
      </mesh>
      <mesh position={[0, 1.55, 0.38]} castShadow={false}>
        <boxGeometry args={[0.95, 0.72, 0.08]} />
        <meshStandardMaterial
          color="#111"
          emissive={accent}
          emissiveIntensity={0.55}
          flatShading
        />
      </mesh>
      <mesh position={[0, 0.95, 0.48]} rotation={[-0.55, 0, 0]} castShadow={false}>
        <boxGeometry args={[0.95, 0.35, 0.08]} />
        <meshStandardMaterial color="#636e72" flatShading />
      </mesh>
      <mesh position={[-0.22, 0.92, 0.58]} castShadow={false}>
        <cylinderGeometry args={[0.06, 0.06, 0.05, 8]} />
        <meshStandardMaterial color="#fd79a8" emissive="#e84393" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.05, 0.92, 0.58]} castShadow={false}>
        <cylinderGeometry args={[0.06, 0.06, 0.05, 8]} />
        <meshStandardMaterial color="#74b9ff" emissive="#0984e3" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.28, 0.92, 0.55]} castShadow={false}>
        <boxGeometry args={[0.18, 0.05, 0.12]} />
        <meshStandardMaterial color="#dfe6e9" flatShading />
      </mesh>
      <mesh position={[0, 2.22, 0.05]} castShadow={false}>
        <boxGeometry args={[1.25, 0.28, 0.35]} />
        <meshStandardMaterial color="#1e272e" flatShading />
      </mesh>
      <mesh position={[0, 2.22, 0.24]} castShadow={false}>
        <boxGeometry args={[1.05, 0.16, 0.04]} />
        <meshStandardMaterial
          color="#ffeaa7"
          emissive="#fdcb6e"
          emissiveIntensity={0.45}
          flatShading
        />
      </mesh>
      <mesh position={[0, 0.08, 0.15]} castShadow={false}>
        <boxGeometry args={[1.25, 0.16, 1.05]} />
        <meshStandardMaterial color="#2d3436" flatShading />
      </mesh>
    </group>
  )
}
