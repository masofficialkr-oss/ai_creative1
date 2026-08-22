import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import MinigameManager from '../../managers/MinigameManager'
import { useSurfacePose } from './SurfaceGroup'
import { playerPose } from '../../systems/playerPose'
import ExternalModel from './ExternalModel'
import ArcadeCabinet from './decor/ArcadeCabinet'
import { ASSETS } from '../../config/assets'

const DIST = 5.2
const TIP_DIST = 14
const worldPos = new THREE.Vector3()

function Station({ game }) {
  const { position, quaternion } = useSurfacePose(game.lat, game.lon, 0)
  const meshRef = useRef(null)
  const nearRef = useRef(false)
  const tipRef = useRef(false)
  const setInteractable = useGameStore((s) => s.setInteractable)
  const showMinigameTip = useGameStore((s) => s.showMinigameTip)
  const openMinigame = useGameStore((s) => s.openMinigame)
  const accent = game.id.includes('fake') ? '#74b9ff' : '#ff6bcb'

  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'KeyE' || !nearRef.current) return
      const { modalContent, activeEvent, activeMinigame } = useGameStore.getState()
      if (modalContent || activeEvent || activeMinigame) return
      if (document.pointerLockElement) document.exitPointerLock()
      openMinigame(game)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [game, openMinigame])

  useFrame(() => {
    if (!meshRef.current) return
    const { isStarted, modalContent, activeEvent, activeMinigame, minigameTipSeen } =
      useGameStore.getState()
    if (!isStarted || modalContent || activeEvent || activeMinigame) {
      if (nearRef.current) {
        nearRef.current = false
        setInteractable(false)
      }
      return
    }
    meshRef.current.getWorldPosition(worldPos)
    const dist = playerPose.position.distanceTo(worldPos)
    const near = dist <= DIST
    if (near !== nearRef.current) {
      nearRef.current = near
      setInteractable(near, near ? 'minigame' : null)
    }
    if (!minigameTipSeen && !tipRef.current && dist <= TIP_DIST) {
      tipRef.current = true
      showMinigameTip()
    }
  })

  return (
    <group position={position} quaternion={quaternion}>
      <group ref={meshRef}>
        <ArcadeCabinet accent={accent} />
      </group>
      <mesh position={[0, 2.85, 0]} castShadow={false}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial
          color="#ffeaa7"
          emissive="#fdcb6e"
          emissiveIntensity={0.8}
        />
      </mesh>
      {game.type === 'embed' && (
        <ExternalModel
          path={ASSETS.models.props.boomBox}
          lat={game.lat}
          lon={game.lon + 1.1}
          scale={42}
          offsetY={0.15}
        />
      )}
    </group>
  )
}

export default function MinigameStations() {
  const games = MinigameManager.getInstance().getAll()
  return (
    <group>
      {games.map((g) => (
        <Station key={g.id} game={g} />
      ))}
    </group>
  )
}
