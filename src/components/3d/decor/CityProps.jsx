import SurfaceObject from '../SurfaceGroup'

/** 가로수 (세그먼트 증가) */
export function StreetTree({ lat, lon, scale = 1 }) {
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0}>
      <group scale={scale}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.25, 1.8, 12]} />
          <meshStandardMaterial color="#8d6e63" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.3, 0]} castShadow>
          <sphereGeometry args={[1.05, 16, 14]} />
          <meshStandardMaterial color="#2ecc71" roughness={0.75} />
        </mesh>
        <mesh position={[0.45, 2.7, 0.2]} castShadow>
          <sphereGeometry args={[0.7, 14, 12]} />
          <meshStandardMaterial color="#27ae60" />
        </mesh>
        <mesh position={[-0.35, 2.55, -0.25]} castShadow>
          <sphereGeometry args={[0.65, 14, 12]} />
          <meshStandardMaterial color="#1e8449" />
        </mesh>
      </group>
    </SurfaceObject>
  )
}

/** 전봇대/가로등 */
export function UtilityPole({ lat, lon, lit = true }) {
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0}>
      <group>
        <mesh position={[0, 2.4, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.16, 4.8, 10]} />
          <meshStandardMaterial color="#7f8c8d" metalness={0.4} />
        </mesh>
        <mesh position={[0.55, 4.5, 0]} castShadow>
          <boxGeometry args={[1.3, 0.12, 0.12]} />
          <meshStandardMaterial color="#95a5a6" />
        </mesh>
        <mesh position={[1.1, 4.25, 0]} castShadow>
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial
            color="#fceabb"
            emissive={lit ? '#f9e79f' : '#000000'}
            emissiveIntensity={lit ? 0.8 : 0}
          />
        </mesh>
      </group>
    </SurfaceObject>
  )
}

/** 벤치 */
export function Bench({ lat, lon }) {
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0}>
      <group>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.6, 0.12, 0.5]} />
          <meshStandardMaterial color="#6d4c41" />
        </mesh>
        <mesh position={[0, 0.75, -0.2]} castShadow>
          <boxGeometry args={[1.6, 0.45, 0.1]} />
          <meshStandardMaterial color="#5d4037" />
        </mesh>
        <mesh position={[-0.65, 0.25, 0]} castShadow>
          <boxGeometry args={[0.1, 0.5, 0.45]} />
          <meshStandardMaterial color="#455a64" />
        </mesh>
        <mesh position={[0.65, 0.25, 0]} castShadow>
          <boxGeometry args={[0.1, 0.5, 0.45]} />
          <meshStandardMaterial color="#455a64" />
        </mesh>
      </group>
    </SurfaceObject>
  )
}

/** 보도블록 타일 패치 */
export function SidewalkPatch({ lat, lon, size = 3 }) {
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0.04}>
      <mesh receiveShadow>
        <boxGeometry args={[size, 0.08, size]} />
        <meshStandardMaterial color="#b2bec3" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[size * 0.96, 0.02, size * 0.96]} />
        <meshStandardMaterial color="#dfe6e9" roughness={0.88} />
      </mesh>
    </SurfaceObject>
  )
}

/** 풀 덩어리 (보도 사이 녹지) */
export function GrassTuft({ lat, lon }) {
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0.02}>
      <mesh>
        <cylinderGeometry args={[0.55, 0.65, 0.12, 10]} />
        <meshStandardMaterial color="#6ab04c" />
      </mesh>
    </SurfaceObject>
  )
}

export function Fountain({ lat, lon }) {
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0}>
      <group>
        <mesh position={[0, 0.2, 0]} receiveShadow>
          <cylinderGeometry args={[1.8, 2, 0.35, 24]} />
          <meshStandardMaterial color="#95a5a6" />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[1.35, 1.35, 0.25, 24]} />
          <meshStandardMaterial color="#74b9ff" transparent opacity={0.8} />
        </mesh>
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.35, 1, 12]} />
          <meshStandardMaterial color="#b2bec3" />
        </mesh>
        <mesh position={[0, 1.55, 0]} castShadow>
          <sphereGeometry args={[0.45, 16, 14]} />
          <meshStandardMaterial color="#81ecec" metalness={0.2} />
        </mesh>
      </group>
    </SurfaceObject>
  )
}
