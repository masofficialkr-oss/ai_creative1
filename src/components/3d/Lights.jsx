import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import { getPreset } from '../../config/quality'
import { playerPose } from '../../systems/playerPose'

const _lightPos = new THREE.Vector3()

export default function Lights() {
  const qualityTier = useGameStore((s) => s.qualityTier)
  const weather = useGameStore((s) => s.weather)
  const preset = getPreset(qualityTier)
  const shadowSize = preset.shadowMapSize
  const lightRef = useRef(null)
  const ambientRef = useRef(null)
  const hemiRef = useRef(null)
  const accumRef = useRef(0)

  const sunIntensity = weather === 'rain' ? 0.55 : weather === 'cloudy' ? 0.85 : 1.45
  const ambientIntensity = weather === 'rain' ? 0.28 : weather === 'cloudy' ? 0.34 : 0.4

  useFrame((_, delta) => {
    const light = lightRef.current
    if (!light?.target) return
    const p = playerPose.position
    if (p.lengthSq() < 1) return

    light.intensity = sunIntensity
    if (ambientRef.current) ambientRef.current.intensity = ambientIntensity
    if (hemiRef.current) hemiRef.current.intensity = weather === 'rain' ? 0.32 : 0.5

    accumRef.current += delta
    if (accumRef.current < 1 / 30) return
    accumRef.current = 0

    _lightPos.set(p.x + 35, p.y + 70, p.z + 25)
    light.position.lerp(_lightPos, 0.35)
    light.target.position.lerp(p, 0.35)
    light.target.updateMatrixWorld()
  })

  return (
    <>
      <ambientLight ref={ambientRef} intensity={ambientIntensity} color="#eaf2ff" />
      <hemisphereLight
        ref={hemiRef}
        intensity={0.5}
        color={weather === 'rain' ? '#9aafc0' : '#d6eaff'}
        groundColor="#4e7a43"
      />
      <directionalLight
        ref={lightRef}
        castShadow={preset.shadows}
        position={[90, 140, 50]}
        intensity={sunIntensity}
        color={weather === 'rain' ? '#c5d4e0' : '#fff4d6'}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-bias={-0.00025}
        shadow-normalBias={0.05}
        shadow-camera-far={120}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
      >
        <object3D attach="target" position={[0, 120, 0]} />
      </directionalLight>
      {preset.fillLight && (
        <directionalLight position={[-60, 40, -80]} intensity={0.3} color="#a8c7ff" />
      )}
    </>
  )
}
