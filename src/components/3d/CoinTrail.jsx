import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useSurfacePose } from './SurfaceGroup'
import { playerPose } from '../../systems/playerPose'
import { useGameStore } from '../../store/store'
import { audioManager } from '../../systems/audio/audioManager'
import WorldManager from '../../managers/WorldManager'
import { sampleAlongPath } from '../../utils/pathSampler'
import { COIN_SPACING, COIN_TOTAL } from '../../data/coins'

const tmp = new THREE.Vector3()

function Coin({ lat, lon, id }) {
  const { position, quaternion } = useSurfacePose(lat, lon, 0.9)
  const collected = useGameStore((s) => s.collectedCoinIds.includes(id))
  const ref = useRef(null)

  useFrame((_, dt) => {
    if (collected || !ref.current) return
    ref.current.rotation.y += dt * 2.5
    ref.current.getWorldPosition(tmp)
    if (playerPose.position.distanceTo(tmp) < 2.2) {
      const store = useGameStore.getState()
      if (store.collectedCoinIds.includes(id)) return
      audioManager.playSfx('placeB')
      store.collectCoin(id)
    }
  })

  if (collected) return null

  return (
    <group position={position} quaternion={quaternion}>
      <mesh ref={ref} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.08, 20]} />
        <meshStandardMaterial
          color="#f1c40f"
          metalness={0.7}
          roughness={0.25}
          emissive="#f39c12"
          emissiveIntensity={0.25}
        />
      </mesh>
    </group>
  )
}

/** 코인 간 월드 거리. 경로 전체(약 795u)에 COIN_TOTAL개가 고르게 깔린다. */

export default function CoinTrail() {
  const coins = useRef(null)
  if (!coins.current) {
    const points = WorldManager.getInstance().path
    coins.current = sampleAlongPath(points, COIN_SPACING)
      .slice(0, COIN_TOTAL)
      .map((p, i) => ({ id: `coin-${i}`, lat: p.lat, lon: p.lon }))
  }

  return (
    <group>
      {coins.current.map((c) => (
        <Coin key={c.id} {...c} />
      ))}
    </group>
  )
}
