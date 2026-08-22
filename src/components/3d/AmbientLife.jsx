import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import ExternalModel from './ExternalModel'
import SurfaceObject from './SurfaceGroup'
import { ANIMAL_SPOTS, CAT_SPOTS, VILLAGERS } from '../../data/ambientLife'

function PrimitiveCat({ scale = 1 }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.28, 0]} castShadow={false}>
        <boxGeometry args={[0.45, 0.28, 0.7]} />
        <meshStandardMaterial color="#d4a574" flatShading />
      </mesh>
      <mesh position={[0, 0.48, 0.28]} castShadow={false}>
        <boxGeometry args={[0.32, 0.28, 0.32]} />
        <meshStandardMaterial color="#d4a574" flatShading />
      </mesh>
      <mesh position={[-0.1, 0.66, 0.28]} castShadow={false}>
        <coneGeometry args={[0.06, 0.14, 4]} />
        <meshStandardMaterial color="#c48a5a" flatShading />
      </mesh>
      <mesh position={[0.1, 0.66, 0.28]} castShadow={false}>
        <coneGeometry args={[0.06, 0.14, 4]} />
        <meshStandardMaterial color="#c48a5a" flatShading />
      </mesh>
      <mesh position={[0, 0.35, -0.4]} rotation={[0.4, 0, 0]} castShadow={false}>
        <boxGeometry args={[0.08, 0.08, 0.35]} />
        <meshStandardMaterial color="#c48a5a" flatShading />
      </mesh>
    </group>
  )
}

function PrimitiveVillager({ palette = '#6c8ea8', accent = '#f0d5c0', scale = 1 }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.55, 0]} castShadow={false}>
        <capsuleGeometry args={[0.26, 0.5, 4, 8]} />
        <meshStandardMaterial color={palette} flatShading />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow={false}>
        <sphereGeometry args={[0.26, 10, 10]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
    </group>
  )
}

function BobbingCat({ lat, lon, yaw }) {
  const ref = useRef(null)
  const phase = useMemo(() => (lat + lon) * 0.17, [lat, lon])
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = Math.sin(clock.elapsedTime * 2 + phase) * 0.04
  })
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0}>
      <group ref={ref} rotation={[0, yaw, 0]}>
        <PrimitiveCat scale={1.05} />
      </group>
    </SurfaceObject>
  )
}

function IdleVillager({ lat, lon, yaw, palette, accent }) {
  const ref = useRef(null)
  const phase = useMemo(() => (lat - lon) * 0.13, [lat, lon])
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = Math.sin(clock.elapsedTime * 1.5 + phase) * 0.025
  })
  return (
    <SurfaceObject lat={lat} lon={lon} altitude={0}>
      <group ref={ref} rotation={[0, yaw, 0]}>
        <PrimitiveVillager palette={palette} accent={accent} scale={0.95} />
      </group>
    </SurfaceObject>
  )
}

/**
 * 길가 생명감. GLB는 별도 Suspense — 고양/주민은 로딩에 막히지 않는다.
 * 동물 GLB는 원본이 거대하므로 ambientLife.js의 정규화 scale을 쓴다.
 */
export default function AmbientLife() {
  return (
    <group>
      {CAT_SPOTS.map((c, i) => (
        <BobbingCat key={`cat-${i}`} lat={c.lat} lon={c.lon} yaw={c.yaw} />
      ))}

      {VILLAGERS.map((v, i) => (
        <IdleVillager
          key={`villager-${i}`}
          lat={v.lat}
          lon={v.lon}
          yaw={v.yaw}
          palette={v.palette}
          accent={v.accent}
        />
      ))}

      <Suspense fallback={null}>
        {ANIMAL_SPOTS.map((a, i) => (
          <ExternalModel
            key={`${a.kind}-${i}`}
            path={a.path}
            lat={a.lat}
            lon={a.lon}
            scale={a.scale}
            offsetY={a.kind === 'parrot' ? 1.1 : 0}
            rotationY={(i % 5) * 0.7}
          />
        ))}
      </Suspense>
    </group>
  )
}
