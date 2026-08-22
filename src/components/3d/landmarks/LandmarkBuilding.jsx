import { CuboidCollider, RigidBody } from '@react-three/rapier'
import SurfaceObject from '../SurfaceGroup'

const glass = '#9ec9e8'
const concrete = '#dfe4ea'
const dark = '#2f3640'
const accentSteel = '#718093'

/**
 * 현대식 진입 가능 건축물
 * - 부모 SurfaceObject로 기립 고정
 * - 내부 공간 + 정면 개구부
 */
export default function LandmarkBuilding({
  lat,
  lon,
  altitude = 0,
  heading = null,
  variant = 'towerOffice',
  labelColor = '#74b9ff',
  scale = 1,
  enterable = true,
}) {
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={altitude} heading={heading}>
      <group scale={scale}>
        <RigidBody type="fixed" colliders={false}>
          {/* 바닥 충돌 */}
          <CuboidCollider args={[5.5, 0.2, 5.5]} position={[0, 0.2, 0]} />
          {/* 좌/우/뒤 벽 충돌 (정면 개방) */}
          <CuboidCollider args={[0.25, 4, 5]} position={[-5.2, 4, 0]} />
          <CuboidCollider args={[0.25, 4, 5]} position={[5.2, 4, 0]} />
          <CuboidCollider args={[5, 4, 0.25]} position={[0, 4, -5.2]} />
          {/* 지붕 */}
          <CuboidCollider args={[5.4, 0.25, 5.4]} position={[0, 8.2, 0]} />
        </RigidBody>

        {variant === 'towerOffice' && <TowerOffice accent={labelColor} enterable={enterable} />}
        {variant === 'civic' && <CivicHall accent={labelColor} />}
        {variant === 'gallery' && <GalleryHall accent={labelColor} />}
        {variant === 'plaza' && <PlazaComplex accent={labelColor} />}
        {variant === 'arcade' && <GameCenter accent={labelColor} />}
        {variant === 'studio' && <StudioLoft accent={labelColor} />}
        {variant === 'farm' && <AgriTech accent={labelColor} />}
        {variant === 'award' && <AwardTower accent={labelColor} />}
        {variant === 'retail' && <RetailBlock accent={labelColor} />}
        {variant === 'lab' && <TechLab accent={labelColor} />}
      </group>
    </SurfaceObject>
  )
}

function WindowGrid({ width, height, depth = 0.08, cols = 4, rows = 5, color = glass }) {
  const meshes = []
  const cellW = width / cols
  const cellH = height / rows
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = -width / 2 + cellW * (c + 0.5)
      const y = cellH * (r + 0.5)
      meshes.push(
        <mesh key={`${r}-${c}`} position={[x, y, 0]} castShadow>
          <boxGeometry args={[cellW * 0.72, cellH * 0.62, depth]} />
          <meshStandardMaterial
            color={color}
            metalness={0.35}
            roughness={0.15}
            transparent
            opacity={0.75}
          />
        </mesh>,
      )
    }
  }
  return <group>{meshes}</group>
}

function FloorPad() {
  return (
    <mesh position={[0, 0.05, 0]} receiveShadow>
      <boxGeometry args={[11, 0.1, 11]} />
      <meshStandardMaterial color="#b2bec3" roughness={0.85} />
    </mesh>
  )
}

function TowerOffice({ accent }) {
  return (
    <group>
      <FloorPad />
      {/* 본체 */}
      <mesh position={[0, 4, -1]} castShadow receiveShadow>
        <boxGeometry args={[10, 8, 8]} />
        <meshStandardMaterial color={concrete} roughness={0.7} />
      </mesh>
      {/* 정면 유리 파사드 (문 영역 비움) */}
      <group position={[0, 1.2, 4.05]}>
        <WindowGrid width={9} height={6.5} cols={5} rows={6} color={accent} />
      </group>
      {/* 출입 프레임 */}
      <mesh position={[-2.2, 2.2, 4.1]} castShadow>
        <boxGeometry args={[0.35, 4.4, 0.35]} />
        <meshStandardMaterial color={dark} />
      </mesh>
      <mesh position={[2.2, 2.2, 4.1]} castShadow>
        <boxGeometry args={[0.35, 4.4, 0.35]} />
        <meshStandardMaterial color={dark} />
      </mesh>
      <mesh position={[0, 4.5, 4.1]} castShadow>
        <boxGeometry args={[4.8, 0.35, 0.35]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      {/* 옥상 설비 */}
      <mesh position={[0, 8.6, -1]} castShadow>
        <boxGeometry args={[4, 0.8, 3]} />
        <meshStandardMaterial color={accentSteel} />
      </mesh>
      {/* 내부 바닥 */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[9.5, 0.12, 9.5]} />
        <meshStandardMaterial color="#dcdde1" />
      </mesh>
    </group>
  )
}

function CivicHall({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 3.5, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[12, 7, 9]} />
        <meshStandardMaterial color="#dfe6e9" roughness={0.65} />
      </mesh>
      <mesh position={[0, 7.4, -0.5]} castShadow>
        <boxGeometry args={[12.6, 0.5, 9.6]} />
        <meshStandardMaterial color={accent} metalness={0.2} />
      </mesh>
      {[-3.5, 0, 3.5].map((x) => (
        <mesh key={x} position={[x, 2.2, 4.3]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 4.4, 16]} />
          <meshStandardMaterial color="#f5f6fa" />
        </mesh>
      ))}
      <group position={[0, 1.5, 4.55]}>
        <WindowGrid width={10} height={4.5} cols={6} rows={3} />
      </group>
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[10, 0.12, 8]} />
        <meshStandardMaterial color="#ced6e0" />
      </mesh>
    </group>
  )
}

function GalleryHall({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[11, 6.4, 10]} />
        <meshStandardMaterial color="#f1f2f6" />
      </mesh>
      <mesh position={[0, 6.7, 0]} castShadow>
        <boxGeometry args={[11.5, 0.4, 10.5]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      <mesh position={[0, 3, 5.1]} castShadow>
        <boxGeometry args={[4, 5.5, 0.2]} />
        <meshStandardMaterial color={glass} transparent opacity={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[9.5, 0.12, 9]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  )
}

function PlazaComplex({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[-2.5, 2.5, -1]} castShadow receiveShadow>
        <boxGeometry args={[6, 5, 7]} />
        <meshStandardMaterial color="#fab1a0" />
      </mesh>
      <mesh position={[3, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[5, 7, 6]} />
        <meshStandardMaterial color="#ffeaa7" />
      </mesh>
      <mesh position={[0, 0.2, 3]} receiveShadow>
        <cylinderGeometry args={[3.2, 3.2, 0.25, 32]} />
        <meshStandardMaterial color={accent} />
      </mesh>
    </group>
  )
}

function GameCenter({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 3, 0]} castShadow receiveShadow>
        <boxGeometry args={[11, 6, 9]} />
        <meshStandardMaterial color="#ff7675" />
      </mesh>
      <mesh position={[0, 6.4, 0]} castShadow>
        <boxGeometry args={[11.5, 0.6, 2]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[-2.5, 1.4, 4.6]} castShadow>
        <boxGeometry args={[1.4, 2.5, 1]} />
        <meshStandardMaterial color={dark} />
      </mesh>
      <mesh position={[2.5, 1.4, 4.6]} castShadow>
        <boxGeometry args={[1.4, 2.5, 1]} />
        <meshStandardMaterial color="#2d3436" />
      </mesh>
    </group>
  )
}

function StudioLoft({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[10, 6.4, 10]} />
        <meshStandardMaterial color="#a29bfe" />
      </mesh>
      <mesh position={[0, 6.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[7.2, 2.2, 4]} />
        <meshStandardMaterial color="#6c5ce7" />
      </mesh>
      <group position={[0, 1.2, 5.1]}>
        <WindowGrid width={8} height={4} cols={4} rows={3} color={accent} />
      </group>
    </group>
  )
}

function AgriTech({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[11, 5.6, 9]} />
        <meshStandardMaterial color="#55efc4" />
      </mesh>
      <mesh position={[0, 6, 0]} castShadow>
        <boxGeometry args={[11.5, 0.4, 9.5]} />
        <meshStandardMaterial color="#00b894" />
      </mesh>
      <mesh position={[0, 0.35, 5.5]} receiveShadow>
        <boxGeometry args={[10, 0.3, 1.4]} />
        <meshStandardMaterial color="#74b9ff" metalness={0.2} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, 2.5, 4.6]} castShadow>
        <boxGeometry args={[2.5, 3.5, 0.2]} />
        <meshStandardMaterial color={accent} />
      </mesh>
    </group>
  )
}

function AwardTower({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[3.5, 4, 0.8, 24]} />
        <meshStandardMaterial color="#fff8e1" />
      </mesh>
      <mesh position={[0, 5, 0]} castShadow>
        <boxGeometry args={[3.2, 9, 3.2]} />
        <meshStandardMaterial color="#ffeaa7" metalness={0.3} />
      </mesh>
      <mesh position={[0, 10.2, 0]} castShadow>
        <octahedronGeometry args={[1.6, 0]} />
        <meshStandardMaterial color={accent} metalness={0.55} roughness={0.2} />
      </mesh>
    </group>
  )
}

function RetailBlock({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[10, 4.4, 8]} />
        <meshStandardMaterial color="#81ecec" />
      </mesh>
      <mesh position={[0, 4.7, 0]} castShadow>
        <boxGeometry args={[10.4, 0.35, 8.4]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      <group position={[0, 1, 4.1]}>
        <WindowGrid width={9} height={3} cols={5} rows={2} />
      </group>
    </group>
  )
}

function TechLab({ accent }) {
  return (
    <group>
      <FloorPad />
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[12, 7, 10]} />
        <meshStandardMaterial color="#636e72" metalness={0.25} roughness={0.45} />
      </mesh>
      <mesh position={[0, 7.3, 0]} castShadow>
        <boxGeometry args={[8, 1.2, 6]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.15} />
      </mesh>
      <group position={[0, 1.5, 5.1]}>
        <WindowGrid width={10} height={5} cols={6} rows={4} color="#81ecec" />
      </group>
    </group>
  )
}
