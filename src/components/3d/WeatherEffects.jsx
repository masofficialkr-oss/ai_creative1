import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import { playerPose } from '../../systems/playerPose'

const CLOUD_COUNT = 6
const RAIN_COUNT = 420
const _up = new THREE.Vector3()
const _east = new THREE.Vector3()
const _north = new THREE.Vector3()
const _tmp = new THREE.Vector3()
const _yUp = new THREE.Vector3(0, 1, 0)

/**
 * 흐림=구름, 비=파티클. 플레이어 주변 로컬 스카이만 갱신해 드로우콜을 고정한다.
 */
export default function WeatherEffects() {
  const weather = useGameStore((s) => s.weather)
  const cloudGroup = useRef(null)
  const rainRef = useRef(null)
  const velocities = useMemo(() => new Float32Array(RAIN_COUNT), [])

  const cloudOffsets = useMemo(() => {
    const out = []
    for (let i = 0; i < CLOUD_COUNT; i += 1) {
      const a = (i / CLOUD_COUNT) * Math.PI * 2
      out.push({
        x: Math.cos(a) * (18 + (i % 3) * 6),
        y: 14 + (i % 4) * 2.2,
        z: Math.sin(a) * (16 + (i % 2) * 7),
        s: 2.4 + (i % 5) * 0.55,
        phase: i * 0.7,
      })
    }
    return out
  }, [])

  const rainGeo = useMemo(() => {
    const positions = new Float32Array(RAIN_COUNT * 3)
    for (let i = 0; i < RAIN_COUNT; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 28
      positions[i * 3 + 1] = Math.random() * 22
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28
      velocities[i] = 12 + Math.random() * 10
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [velocities])

  useFrame((_, delta) => {
    const origin = playerPose.position
    if (origin.lengthSq() < 1) return
    _up.copy(origin).normalize()
    _east.set(0, 1, 0).cross(_up)
    if (_east.lengthSq() < 1e-6) _east.set(1, 0, 0)
    _east.normalize()
    _north.copy(_up).cross(_east).normalize()

    if (cloudGroup.current) {
      cloudGroup.current.visible = weather === 'cloudy' || weather === 'rain'
      cloudGroup.current.children.forEach((child, i) => {
        const o = cloudOffsets[i]
        if (!o) return
        const drift = Math.sin(performance.now() * 0.00015 + o.phase) * 2.5
        _tmp
          .copy(origin)
          .addScaledVector(_up, o.y)
          .addScaledVector(_east, o.x + drift)
          .addScaledVector(_north, o.z)
        child.position.copy(_tmp)
        child.scale.setScalar(o.s * (weather === 'rain' ? 1.15 : 1))
        child.quaternion.setFromUnitVectors(_yUp, _up)
      })
    }

    const rain = rainRef.current
    if (rain) {
      rain.visible = weather === 'rain'
      if (weather === 'rain') {
        rain.position.copy(origin).addScaledVector(_up, 8)
        rain.quaternion.setFromUnitVectors(_yUp, _up)
        const pos = rain.geometry.attributes.position
        const arr = pos.array
        for (let i = 0; i < RAIN_COUNT; i += 1) {
          arr[i * 3 + 1] -= velocities[i] * delta
          if (arr[i * 3 + 1] < -2) {
            arr[i * 3 + 1] = 20 + Math.random() * 4
            arr[i * 3] = (Math.random() - 0.5) * 28
            arr[i * 3 + 2] = (Math.random() - 0.5) * 28
          }
        }
        pos.needsUpdate = true
      }
    }
  })

  return (
    <group>
      <group ref={cloudGroup} visible={false}>
        {cloudOffsets.map((o, i) => (
          <mesh key={`cloud-${i}`} castShadow={false}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial
              color={weather === 'rain' ? '#7f8c9a' : '#dfe6ee'}
              flatShading
              transparent
              opacity={0.82}
            />
          </mesh>
        ))}
      </group>
      <points ref={rainRef} geometry={rainGeo} visible={false} frustumCulled={false}>
        <pointsMaterial
          color="#b8d4ea"
          size={0.12}
          sizeAttenuation
          transparent
          opacity={0.75}
          depthWrite={false}
        />
      </points>
    </group>
  )
}
