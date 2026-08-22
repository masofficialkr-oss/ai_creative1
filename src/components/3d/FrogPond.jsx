import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import SurfaceObject, { useSurfacePose } from './SurfaceGroup'
import { playerPose } from '../../systems/playerPose'
import { audioManager } from '../../systems/audio/audioManager'
import { FROG_COUNT, POND } from '../../data/pond'

const _up = new THREE.Vector3()
const _east = new THREE.Vector3()
const _north = new THREE.Vector3()
const _pos = new THREE.Vector3()
const _center = new THREE.Vector3()
const _yUp = new THREE.Vector3(0, 1, 0)

function FrogMesh() {
  return (
    <group>
      <mesh position={[0, 0.18, 0]} castShadow={false}>
        <sphereGeometry args={[0.22, 8, 6]} />
        <meshStandardMaterial color="#5a9e4b" flatShading />
      </mesh>
      <mesh position={[0.12, 0.28, 0.14]} castShadow={false}>
        <sphereGeometry args={[0.07, 6, 4]} />
        <meshStandardMaterial color="#e8f5e0" flatShading />
      </mesh>
      <mesh position={[-0.12, 0.28, 0.14]} castShadow={false}>
        <sphereGeometry args={[0.07, 6, 4]} />
        <meshStandardMaterial color="#e8f5e0" flatShading />
      </mesh>
      <mesh position={[0.14, 0.3, 0.18]} castShadow={false}>
        <sphereGeometry args={[0.03, 4, 4]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      <mesh position={[-0.14, 0.3, 0.18]} castShadow={false}>
        <sphereGeometry args={[0.03, 4, 4]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
    </group>
  )
}

function HoppingFrog({ index, frame }) {
  const ref = useRef(null)
  const state = useMemo(
    () => ({
      x: (Math.random() - 0.5) * POND.frogRadius * 0.8,
      z: (Math.random() - 0.5) * POND.frogRadius * 0.8,
      vx: 0,
      vz: 0,
      hopT: Math.random() * 1.4,
      yaw: Math.random() * Math.PI * 2,
    }),
    [],
  )
  void index

  useFrame((_, delta) => {
    const frog = ref.current
    const basis = frame.current
    if (!frog || !basis) return

    state.hopT -= delta
    if (state.hopT <= 0) {
      const ang = Math.random() * Math.PI * 2
      const speed = 1.6 + Math.random() * 1.4
      state.vx = Math.cos(ang) * speed
      state.vz = Math.sin(ang) * speed
      state.yaw = ang
      state.hopT = 0.55 + Math.random() * 0.9
    }

    state.x += state.vx * delta
    state.z += state.vz * delta
    state.vx *= 0.92
    state.vz *= 0.92

    if (Math.hypot(state.x, state.z) > POND.frogRadius) {
      state.x = 0
      state.z = 0
      state.vx = 0
      state.vz = 0
    }

    const hop = Math.max(0, Math.sin((0.55 - Math.min(state.hopT, 0.55)) * Math.PI)) * 0.45
    _pos
      .copy(basis.center)
      .addScaledVector(basis.east, state.x)
      .addScaledVector(basis.north, state.z)
      .addScaledVector(basis.up, hop)
    frog.position.copy(_pos)
    frog.quaternion.setFromUnitVectors(_yUp, basis.up)
    frog.rotateY(state.yaw)
  })

  return (
    <group ref={ref}>
      <FrogMesh />
    </group>
  )
}

/**
 * 중반 구석 연못 + 개구리. 근접 시 울음소리, 개구리는 반경 밖이면 중앙 스폰.
 */
export default function FrogPond() {
  const waterRef = useRef(null)
  const bankRef = useRef(null)
  const frame = useRef(null)
  const soundAcc = useRef(0)
  const { position } = useSurfacePose(POND.lat, POND.lon, 0.02)

  const basisStore = useMemo(
    () => ({
      center: new THREE.Vector3(),
      up: new THREE.Vector3(),
      east: new THREE.Vector3(),
      north: new THREE.Vector3(),
    }),
    [],
  )

  useFrame((_, delta) => {
    _center.fromArray(position)
    _up.copy(_center).normalize()
    _east.set(0, 1, 0).cross(_up)
    if (_east.lengthSq() < 1e-6) _east.set(1, 0, 0)
    _east.normalize()
    _north.copy(_up).cross(_east).normalize()

    basisStore.center.copy(_center)
    basisStore.up.copy(_up)
    basisStore.east.copy(_east)
    basisStore.north.copy(_north)
    frame.current = basisStore

    if (waterRef.current) {
      waterRef.current.position.copy(_center).addScaledVector(_up, 0.06)
      waterRef.current.quaternion.setFromUnitVectors(_yUp, _up)
    }
    if (bankRef.current) {
      bankRef.current.position.copy(_center).addScaledVector(_up, 0.02)
      bankRef.current.quaternion.setFromUnitVectors(_yUp, _up)
    }

    const dist = playerPose.position.distanceTo(_center)
    if (dist <= POND.soundRadius) {
      soundAcc.current += delta
      if (soundAcc.current >= 1.6) {
        soundAcc.current = 0
        audioManager.playFrogCroak()
      }
    } else {
      soundAcc.current = 0
    }
  })

  return (
    <group>
      <mesh ref={bankRef}>
        <cylinderGeometry args={[POND.radius + 0.55, POND.radius + 0.7, 0.18, 24]} />
        <meshStandardMaterial color="#6b8f4e" flatShading />
      </mesh>
      <mesh ref={waterRef}>
        <cylinderGeometry args={[POND.radius, POND.radius, 0.08, 24]} />
        <meshStandardMaterial
          color="#3d8ea8"
          emissive="#1b6b7a"
          emissiveIntensity={0.2}
          transparent
          opacity={0.88}
          flatShading
        />
      </mesh>
      <SurfaceObject lat={POND.lat} lon={POND.lon} altitude={0.05}>
        <mesh position={[0.9, 0.15, 0.4]} castShadow={false}>
          <sphereGeometry args={[0.25, 6, 4]} />
          <meshStandardMaterial color="#7a9e55" flatShading />
        </mesh>
        <mesh position={[-0.7, 0.12, -0.5]} castShadow={false}>
          <sphereGeometry args={[0.2, 6, 4]} />
          <meshStandardMaterial color="#6f9450" flatShading />
        </mesh>
      </SurfaceObject>
      {Array.from({ length: FROG_COUNT }, (_, i) => (
        <HoppingFrog key={`frog-${i}`} index={i} frame={frame} />
      ))}
    </group>
  )
}
