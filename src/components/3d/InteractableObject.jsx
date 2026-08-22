import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import { useSurfacePose } from './SurfaceGroup'
import { playerPose } from '../../systems/playerPose'
import { getCollectible } from '../../data/collectibles'

const INTERACT_DISTANCE = 5.5
const worldPos = new THREE.Vector3()

/**
 * 건물 정중앙 상호작용 기둥.
 * collectibleId가 있으면 E로 실적 우편을 수집한다.
 */
export default function InteractableObject({
  lat,
  lon,
  altitude = 0,
  size = [0.7, 1.5, 0.7],
  color = '#f0c75e',
  collectibleId = null,
  title = '제목 없음',
  text = '내용 없음',
}) {
  const meshRef = useRef(null)
  const isNearRef = useRef(false)
  const { position, quaternion } = useSurfacePose(lat, lon, altitude)

  const setInteractable = useGameStore((s) => s.setInteractable)
  const openModal = useGameStore((s) => s.openModal)
  const collectRecord = useGameStore((s) => s.collectRecord)
  const collected = useGameStore((s) =>
    collectibleId ? s.collectedIds.includes(collectibleId) : false,
  )

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.code !== 'KeyE') return
      if (!isNearRef.current) return
      const { modalContent, activeEvent, activeLetter } = useGameStore.getState()
      if (modalContent || activeEvent || activeLetter) return

      event.preventDefault()
      if (document.pointerLockElement) document.exitPointerLock()

      if (collectibleId && getCollectible(collectibleId)) {
        collectRecord(collectibleId)
        return
      }
      openModal({ title, text })
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [title, text, openModal, collectRecord, collectibleId])

  useEffect(() => {
    return () => {
      if (isNearRef.current) {
        isNearRef.current = false
        setInteractable(false)
      }
    }
  }, [setInteractable])

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return

    const { modalContent, isStarted, activeEvent, activeLetter } = useGameStore.getState()
    if (!isStarted || modalContent || activeEvent || activeLetter) {
      if (isNearRef.current) {
        isNearRef.current = false
        setInteractable(false)
      }
      return
    }

    mesh.getWorldPosition(worldPos)
    const near = playerPose.position.distanceTo(worldPos) <= INTERACT_DISTANCE
    if (near !== isNearRef.current) {
      isNearRef.current = near
      setInteractable(near, near ? 'mail' : null)
    }
  })

  return (
    <group position={position} quaternion={quaternion}>
      <mesh ref={meshRef} position={[0, size[1] * 0.5, 0]} castShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={collected ? '#8fa38a' : color}
          flatShading
          emissive={collected ? '#4a5c48' : color}
          emissiveIntensity={collected ? 0.08 : 0.22}
        />
      </mesh>
      {!collected && (
        <mesh position={[0, size[1] + 0.55, 0]}>
          <coneGeometry args={[0.22, 0.55, 4]} />
          <meshStandardMaterial color="#ffe082" emissive="#ffca28" emissiveIntensity={0.7} flatShading />
        </mesh>
      )}
      {!collected && (
        <mesh position={[0, size[1] + 0.15, 0]}>
          <sphereGeometry args={[0.18, 10, 10]} />
          <meshStandardMaterial color="#fff8e1" emissive="#ffe082" emissiveIntensity={0.55} />
        </mesh>
      )}
    </group>
  )
}
