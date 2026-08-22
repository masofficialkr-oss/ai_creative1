import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import WorldManager from '../../managers/WorldManager'
import { useSurfacePose } from './SurfaceGroup'
import { playerPose } from '../../systems/playerPose'

const INTERACT_DISTANCE = 3.5
const worldPos = new THREE.Vector3()

function HintMarker({ hint, collected }) {
  const { position, quaternion } = useSurfacePose(hint.lat, hint.lon, 0)
  const meshRef = useRef(null)
  const nearRef = useRef(false)
  const setInteractable = useGameStore((s) => s.setInteractable)
  const collectHint = useGameStore((s) => s.collectHint)

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.code !== 'KeyE') return
      if (!nearRef.current || collected) return
      const { modalContent, activeEvent, activeLetter } = useGameStore.getState()
      if (modalContent || activeEvent || activeLetter) return
      event.preventDefault()
      if (document.pointerLockElement) document.exitPointerLock()
      collectHint(hint)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hint, collectHint, collected])

  useEffect(() => {
    return () => {
      if (nearRef.current) {
        nearRef.current = false
        setInteractable(false)
      }
    }
  }, [setInteractable])

  useFrame(() => {
    if (collected || !meshRef.current) return
    const { modalContent, isStarted, activeEvent, activeLetter } = useGameStore.getState()
    if (!isStarted || modalContent || activeEvent || activeLetter) {
      if (nearRef.current) {
        nearRef.current = false
        setInteractable(false)
      }
      return
    }

    meshRef.current.getWorldPosition(worldPos)
    const near = playerPose.position.distanceTo(worldPos) <= INTERACT_DISTANCE
    if (near !== nearRef.current) {
      nearRef.current = near
      setInteractable(near, near ? 'hint' : null)
    }
  })

  if (collected) return null

  return (
    <group position={position} quaternion={quaternion}>
      <mesh ref={meshRef} position={[0, 0.55, 0]} castShadow>
        <icosahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial
          color="#7e57c2"
          emissive="#b39ddb"
          emissiveIntensity={0.55}
          flatShading
        />
      </mesh>
    </group>
  )
}

export default function HiddenHints() {
  const foundHintIds = useGameStore((s) => s.foundHintIds)
  const hints = WorldManager.getInstance().hints

  return (
    <group>
      {hints.map((hint) => (
        <HintMarker
          key={hint.id}
          hint={hint}
          collected={foundHintIds.includes(hint.id)}
        />
      ))}
    </group>
  )
}
