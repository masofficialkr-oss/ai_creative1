import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import SurfaceObject, { useSurfacePose } from './SurfaceGroup'
import { playerPose } from '../../systems/playerPose'
import { getCollectible } from '../../data/collectibles'
import { STAMP_LOCAL_OFFSET, STAMP_SURFACE_ALTITUDE } from '../../systems/stampPose'

const INTERACT_DISTANCE = 5.5
const worldPos = new THREE.Vector3()

function StampPlaque({ stamp, color }) {
  return (
    <group>
      <mesh position={[0, 0, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.68, 0.05]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.42}
          roughness={0.55}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.62, 0.74, 0.012]} />
        <meshStandardMaterial color="#f7f1e4" roughness={0.9} />
      </mesh>
      <Text
        position={[0, 0, 0.09]}
        fontSize={0.13}
        color="#1a1a1a"
        anchorX="center"
        anchorY="middle"
        maxWidth={0.48}
        outlineWidth={0.004}
        outlineColor="#ffffff"
      >
        {stamp}
      </Text>
    </group>
  )
}

/**
 * 건물 벽면 우표(collectible) 또는 일반 상호작용 기둥.
 * collectible + heading 이면 도로 쪽 벽에 우표를 붙인다.
 */
export default function InteractableObject({
  lat,
  lon,
  altitude = STAMP_SURFACE_ALTITUDE,
  heading = null,
  size = [0.7, 1.5, 0.7],
  color = '#f0c75e',
  collectibleId = null,
  title = '제목 없음',
  text = '내용 없음',
}) {
  const anchorRef = useRef(null)
  const meshRef = useRef(null)
  const isNearRef = useRef(false)
  const flatPose = useSurfacePose(lat, lon, altitude)
  const collectible = collectibleId ? getCollectible(collectibleId) : null
  const isWallStamp = !!(collectible && heading != null)

  const setInteractable = useGameStore((s) => s.setInteractable)
  const openModal = useGameStore((s) => s.openModal)
  const collectRecord = useGameStore((s) => s.collectRecord)
  const collected = useGameStore((s) =>
    collectibleId ? s.collectedIds.includes(collectibleId) : false,
  )

  const anchorPos = useMemo(
    () => (isWallStamp ? [STAMP_LOCAL_OFFSET.x, STAMP_LOCAL_OFFSET.y, STAMP_LOCAL_OFFSET.z] : [0, size[1] * 0.5, 0]),
    [isWallStamp, size],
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
    const probe = isWallStamp ? anchorRef.current : meshRef.current
    if (!probe) return

    const { modalContent, isStarted, activeEvent, activeLetter } = useGameStore.getState()
    if (!isStarted || modalContent || activeEvent || activeLetter) {
      if (isNearRef.current) {
        isNearRef.current = false
        setInteractable(false)
      }
      return
    }

    probe.getWorldPosition(worldPos)
    const near = playerPose.position.distanceTo(worldPos) <= INTERACT_DISTANCE
    if (near !== isNearRef.current) {
      isNearRef.current = near
      setInteractable(near, near ? 'mail' : null)
    }
  })

  const inner = isWallStamp ? (
    <group ref={anchorRef} position={anchorPos}>
      {!collected && (
        <StampPlaque stamp={collectible.stamp} color={collectible.stampColor} />
      )}
    </group>
  ) : (
    <group ref={anchorRef} position={anchorPos}>
      <mesh ref={meshRef} castShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={collected ? '#8fa38a' : color}
          flatShading
          emissive={collected ? '#4a5c48' : color}
          emissiveIntensity={collected ? 0.08 : 0.22}
        />
      </mesh>
      {!collected && (
        <>
          <mesh position={[0, size[1] * 0.5 + 0.55, 0]}>
            <coneGeometry args={[0.22, 0.55, 4]} />
            <meshStandardMaterial color="#ffe082" emissive="#ffca28" emissiveIntensity={0.7} flatShading />
          </mesh>
          <mesh position={[0, size[1] * 0.5 + 0.15, 0]}>
            <sphereGeometry args={[0.18, 10, 10]} />
            <meshStandardMaterial color="#fff8e1" emissive="#ffe082" emissiveIntensity={0.55} />
          </mesh>
        </>
      )}
    </group>
  )

  if (isWallStamp) {
    return (
      <SurfaceObject lat={lat} lon={lon} altitude={altitude} heading={heading}>
        {inner}
      </SurfaceObject>
    )
  }

  return (
    <group position={flatPose.position} quaternion={flatPose.quaternion}>
      {inner}
    </group>
  )
}
