import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import { playerPose } from '../../systems/playerPose'
import { guideTarget, updateGuideTarget } from '../../systems/guideTarget'

const _up = new THREE.Vector3()
const _down = new THREE.Vector3()
const _fwd = new THREE.Vector3()
const _right = new THREE.Vector3()
const _yUp = new THREE.Vector3(0, 1, 0)
const _zUp = new THREE.Vector3(0, 0, 1)
const _basis = new THREE.Matrix4()

/**
 * 최근접 우표/힌트 위 화살표 + 발밑 링 + 방향 바늘.
 * 힌트 모드일 때 보라색.
 */
export default function GuideBeacon() {
  const arrowRef = useRef(null)
  const ringRef = useRef(null)
  const needleRef = useRef(null)
  const arrowMat = useRef(null)
  const ringMat = useRef(null)
  const needleMat = useRef(null)

  const arrowGeo = useMemo(() => new THREE.ConeGeometry(0.35, 1.1, 5), [])
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.75, 1.05, 32), [])
  const needleGeo = useMemo(() => new THREE.ConeGeometry(0.2, 0.65, 4), [])

  useFrame(({ camera }) => {
    const { showGuide, collectedIds, foundHintIds, isStarted } = useGameStore.getState()
    if (!isStarted) return
    updateGuideTarget(playerPose.position, camera, collectedIds, foundHintIds, showGuide)

    const arrow = arrowRef.current
    const ring = ringRef.current
    const needle = needleRef.current
    if (!arrow || !ring || !needle) return

    const on = showGuide && guideTarget.active
    arrow.visible = on
    ring.visible = on
    needle.visible = on
    if (!on) return

    const hintMode = guideTarget.mode === 'hint'
    const arcadeMode = guideTarget.mode === 'arcade'
    if (arrowMat.current) {
      arrowMat.current.color.set(arcadeMode ? '#fd79a8' : hintMode ? '#ce93d8' : '#ffe082')
      arrowMat.current.emissive.set(arcadeMode ? '#e84393' : hintMode ? '#9c27b0' : '#ffca28')
    }
    if (ringMat.current) {
      ringMat.current.color.set(arcadeMode ? '#fd79a8' : hintMode ? '#b39ddb' : '#a3e635')
    }
    if (needleMat.current) {
      needleMat.current.color.set(arcadeMode ? '#ffeaa7' : hintMode ? '#e1bee7' : '#d9f99d')
    }

    const bob = 2.4 + Math.sin(performance.now() * 0.005) * 0.25
    _up.copy(guideTarget.position).normalize()
    arrow.position.copy(guideTarget.position).addScaledVector(_up, bob)
    _down.copy(_up).multiplyScalar(-1)
    arrow.quaternion.setFromUnitVectors(_yUp, _down)

    _up.copy(playerPose.position).normalize()
    ring.quaternion.setFromUnitVectors(_zUp, _up)
    ring.position.copy(playerPose.position).addScaledVector(_up, 0.12)

    _fwd.copy(guideTarget.position).sub(playerPose.position)
    _fwd.addScaledVector(_up, -_fwd.dot(_up))
    if (_fwd.lengthSq() < 1e-6) _fwd.copy(playerPose.forward)
    _fwd.normalize()
    _right.copy(_up).cross(_fwd).normalize()
    _basis.makeBasis(_right, _fwd, _up)
    needle.quaternion.setFromRotationMatrix(_basis)
    needle.position.copy(playerPose.position).addScaledVector(_up, 0.16).addScaledVector(_fwd, 0.95)
  })

  return (
    <group>
      <mesh ref={arrowRef} geometry={arrowGeo} visible={false}>
        <meshStandardMaterial
          ref={arrowMat}
          color="#ffe082"
          emissive="#ffca28"
          emissiveIntensity={0.85}
          flatShading
        />
      </mesh>
      <mesh ref={ringRef} geometry={ringGeo} visible={false}>
        <meshBasicMaterial
          ref={ringMat}
          color="#a3e635"
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={needleRef} geometry={needleGeo} visible={false}>
        <meshBasicMaterial ref={needleMat} color="#d9f99d" />
      </mesh>
    </group>
  )
}
