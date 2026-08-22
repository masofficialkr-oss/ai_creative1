import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import WorldManager from '../../managers/WorldManager'
import { playerPose } from '../../systems/playerPose'
import { surfacePosition } from '../../config/planet'
import { useSurfacePose } from './SurfaceGroup'

const eventPos = new THREE.Vector3()

function EventBeacon({ lat, lon }) {
  const { position, quaternion } = useSurfacePose(lat, lon, 0.15)
  return (
    <group position={position} quaternion={quaternion}>
      <mesh position={[0, 1.1, 0]}>
        <octahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial color="#fff59d" emissive="#ffee58" emissiveIntensity={0.75} />
      </mesh>
    </group>
  )
}

export default function EventSystem() {
  const triggerEvent = useGameStore((s) => s.triggerEvent)
  const triggeredEventIds = useGameStore((s) => s.triggeredEventIds)
  const events = WorldManager.getInstance().events
  const cooldownRef = useRef(0)

  useFrame((_, delta) => {
    const { activeEvent, modalContent, isStarted } = useGameStore.getState()
    if (!isStarted || activeEvent || modalContent) return

    cooldownRef.current = Math.max(0, cooldownRef.current - delta)
    if (cooldownRef.current > 0) return

    const world = WorldManager.getInstance()
    const origin = playerPose.position

    for (const evt of events) {
      if (world.hasTriggeredEvent(evt.id)) continue
      const [x, y, z] = surfacePosition(evt.lat, evt.lon, 0.5)
      if (origin.distanceTo(eventPos.set(x, y, z)) <= (evt.radius ?? 6)) {
        if (triggerEvent(evt)) {
          cooldownRef.current = 1.5
          break
        }
      }
    }
  })

  return (
    <group>
      {events.map((evt) =>
        triggeredEventIds.includes(evt.id) ? null : (
          <EventBeacon key={evt.id} lat={evt.lat} lon={evt.lon} />
        ),
      )}
    </group>
  )
}
