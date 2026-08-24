import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BallCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { useGameStore } from '../../store/store'
import { PLANET_RADIUS, SPAWN, surfacePosition } from '../../config/planet'
import { playerPose } from '../../systems/playerPose'
import WorldManager from '../../managers/WorldManager'
import {
  clampToPlayable,
  shouldRespawnAtSpawn,
  spawnTranslation,
} from '../../systems/pathBounds'
import {
  exitPointerLockSafe,
  isGameplayBlocked,
  pointerSession,
  requestCanvasPointerLock,
  resetPointerSession,
  syncPointerSession,
} from '../../systems/pointerSession'

const WALK_SPEED = 4.2
const RUN_SPEED = 8.0
const LOOK_SENS = 0.002
const CAM_DIST = 6.2
const CAM_HEIGHT = 2.4
const CAM_LAG_WALK = 42
const CAM_LAG_RUN = 80
const UP_LAG_WALK = 42
const UP_LAG_RUN = 60
const RUN_CAM_SNAP = 0.72
/** 걷기 카메라 위치 보간 하한 — 지연 누적으로 흔들리지 않게 */
const WALK_CAM_MIN = 0.38
const SURFACE_ALT = 0.5
const COLLIDER_RADIUS = 0.45

const up = new THREE.Vector3()
const east = new THREE.Vector3()
const north = new THREE.Vector3()
const moveFwd = new THREE.Vector3()
const moveRight = new THREE.Vector3()
const wish = new THREE.Vector3()
const camTarget = new THREE.Vector3()
const camDesired = new THREE.Vector3()
const lookAt = new THREE.Vector3()
const facing = new THREE.Matrix4()
const backward = new THREE.Vector3()
const spawnPos = surfacePosition(SPAWN.lat, SPAWN.lon, SPAWN.altitude)

const EMPTY_KEYS = {
  KeyW: false,
  KeyA: false,
  KeyS: false,
  KeyD: false,
  ShiftLeft: false,
  ShiftRight: false,
}

/**
 * 3인칭 주인공.
 * 포인터 락이 풀리면 키를 비우고 이동을 멈춰 OS UI 이탈 고착을 막는다.
 */
export default function Player() {
  const bodyRef = useRef(null)
  const characterRef = useRef(null)
  const yawRef = useRef(0)
  const pitchRef = useRef(0.18)
  const lockedRef = useRef(false)
  const smoothedCam = useRef(new THREE.Vector3(...spawnPos))
  const smoothedUp = useRef(new THREE.Vector3(0, 1, 0))
  const smoothedLook = useRef(new THREE.Vector3(...spawnPos))
  const maxPathIndexRef = useRef(0)
  const respawnCooldownRef = useRef(0)
  const relockTimerRef = useRef(0)

  const isStarted = useGameStore((s) => s.isStarted)
  const modalContent = useGameStore((s) => s.modalContent)
  const activeEvent = useGameStore((s) => s.activeEvent)
  const activeMinigame = useGameStore((s) => s.activeMinigame)
  const activeLetter = useGameStore((s) => s.activeLetter)
  const showMinigameTipBanner = useGameStore((s) => s.showMinigameTipBanner)
  const showEnding = useGameStore((s) => s.showEnding)
  const { gl, camera } = useThree()

  const keysRef = useRef({ ...EMPTY_KEYS })

  const clearKeys = () => {
    Object.assign(keysRef.current, EMPTY_KEYS)
  }

  useEffect(() => {
    const onKeyDown = (e) => {
      // 재개 UI 대기 중에는 키 입력 무시 (고착 질주 방지)
      if (pointerSession.needsResume) return
      if (e.code in keysRef.current) keysRef.current[e.code] = true
    }
    const onKeyUp = (e) => {
      if (e.code in keysRef.current) keysRef.current[e.code] = false
    }
    const onFocusLost = () => {
      clearKeys()
    }
    const onVisibility = () => {
      if (document.hidden) clearKeys()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onFocusLost)
    window.addEventListener('pagehide', onFocusLost)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onFocusLost)
      window.removeEventListener('pagehide', onFocusLost)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  useEffect(() => {
    const canvas = gl.domElement
    const onMouseMove = (event) => {
      if (!lockedRef.current) return
      yawRef.current += event.movementX * LOOK_SENS
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current + event.movementY * LOOK_SENS,
        0.05,
        0.85,
      )
    }
    const refreshLock = () => {
      lockedRef.current = document.pointerLockElement === canvas
      syncPointerSession(useGameStore.getState(), canvas)
      if (!lockedRef.current) clearKeys()
    }
    document.addEventListener('pointerlockchange', refreshLock)
    document.addEventListener('pointerlockerror', refreshLock)
    document.addEventListener('mousemove', onMouseMove)
    refreshLock()
    return () => {
      document.removeEventListener('pointerlockchange', refreshLock)
      document.removeEventListener('pointerlockerror', refreshLock)
      document.removeEventListener('mousemove', onMouseMove)
    }
  }, [gl])

  useEffect(() => {
    const canvas = gl.domElement
    const state = useGameStore.getState()
    const blocked = isGameplayBlocked(state)
    syncPointerSession(state, canvas)

    if (blocked) {
      clearKeys()
      exitPointerLockSafe()
      lockedRef.current = false
      if (!state.isStarted) resetPointerSession()
      else syncPointerSession(useGameStore.getState(), canvas)
      return undefined
    }

    // 팝업 닫힌 직후·시작 직후: 가능하면 즉시 재락 (제스처 잔여 시 성공)
    const timer = window.setTimeout(() => {
      requestCanvasPointerLock(canvas)
      syncPointerSession(useGameStore.getState(), canvas)
      lockedRef.current = document.pointerLockElement === canvas
    }, 0)
    return () => window.clearTimeout(timer)
  }, [
    isStarted,
    modalContent,
    activeEvent,
    activeMinigame,
    activeLetter,
    showMinigameTipBanner,
    showEnding,
    gl,
  ])

  useFrame((_, delta) => {
    const body = bodyRef.current
    if (!body) return
    const dt = Math.min(delta, 0.033)
    const canvas = gl.domElement
    const state = useGameStore.getState()
    syncPointerSession(state, canvas)
    lockedRef.current = pointerSession.isLocked

    // 재개 대기·탭 숨김 시에만 키 잔류 방지 (hasFocus 매프레임 검사는
    // 헤드리스 blur 이후 영구 정지·QA 오탐을 만든다. blur/visibility 이벤트로 충분)
    if (pointerSession.needsResume || document.hidden) {
      clearKeys()
    }

    // 팝업이 아닌데 락만 풀린 경우(실기기) 주기적으로 재시도
    if (pointerSession.needsResume) {
      relockTimerRef.current += dt
      if (relockTimerRef.current > 1.2) {
        relockTimerRef.current = 0
        requestCanvasPointerLock(canvas)
      }
    } else {
      relockTimerRef.current = 0
    }

    const t = body.translation()
    camTarget.set(t.x, t.y, t.z)
    const dist = camTarget.length() || 1
    up.copy(camTarget).multiplyScalar(1 / dist)

    const surfaceR = PLANET_RADIUS + SURFACE_ALT
    camTarget.copy(up).multiplyScalar(surfaceR)

    const path = WorldManager.getInstance().path
    const bound = clampToPlayable(camTarget, path, camTarget)
    if (bound.clamped) {
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }

    maxPathIndexRef.current = Math.max(maxPathIndexRef.current, bound.index)
    respawnCooldownRef.current = Math.max(0, respawnCooldownRef.current - dt)
    if (
      respawnCooldownRef.current <= 0 &&
      shouldRespawnAtSpawn(bound.index, bound.count, maxPathIndexRef.current)
    ) {
      const s = spawnTranslation()
      camTarget.set(s.x, s.y, s.z)
      body.setTranslation(s, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      maxPathIndexRef.current = 0
      respawnCooldownRef.current = 4
      smoothedCam.current.copy(camTarget)
      if (import.meta.env.DEV && typeof window !== 'undefined') {
        window.__loopRespawn = (window.__loopRespawn || 0) + 1
      }
    }

    body.setTranslation({ x: camTarget.x, y: camTarget.y, z: camTarget.z }, false)
    playerPose.position.copy(camTarget)
    up.copy(camTarget).normalize()

    east.set(0, 1, 0).cross(up)
    if (east.lengthSq() < 1e-8) east.set(1, 0, 0)
    east.normalize()
    north.copy(up).cross(east).normalize()

    const yaw = yawRef.current
    moveFwd
      .copy(north)
      .multiplyScalar(Math.cos(yaw))
      .addScaledVector(east, Math.sin(yaw))
      .normalize()
    moveRight
      .copy(east)
      .multiplyScalar(Math.cos(yaw))
      .addScaledVector(north, -Math.sin(yaw))
      .normalize()

    playerPose.forward.copy(moveFwd)
    if (characterRef.current) {
      characterRef.current.position.copy(camTarget).addScaledVector(up, -COLLIDER_RADIUS)
      backward.copy(moveFwd).multiplyScalar(-1)
      facing.makeBasis(moveRight, up, backward)
      characterRef.current.quaternion.setFromRotationMatrix(facing)
    }

    const frozen = isGameplayBlocked(state) || pointerSession.needsResume

    wish.set(0, 0, 0)
    let sprint = false
    if (!frozen) {
      const { KeyW, KeyA, KeyS, KeyD, ShiftLeft, ShiftRight } = keysRef.current
      wish.addScaledVector(moveFwd, Number(KeyW) - Number(KeyS))
      wish.addScaledVector(moveRight, Number(KeyD) - Number(KeyA))
      sprint = ShiftLeft || ShiftRight
      const speed = sprint ? RUN_SPEED : WALK_SPEED
      if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed)
    }

    const pitch = pitchRef.current
    const camDist = sprint ? CAM_DIST * 0.92 : CAM_DIST
    camDesired
      .copy(camTarget)
      .addScaledVector(up, CAM_HEIGHT * Math.cos(pitch - 0.2) + 1.2)
      .addScaledVector(moveFwd, -camDist * Math.cos(pitch))
      .addScaledVector(up, camDist * Math.sin(pitch) * 0.35)

    const camLen = camDesired.length()
    if (camLen < PLANET_RADIUS + 1.5) {
      camDesired.multiplyScalar((PLANET_RADIUS + 1.5) / (camLen || 1))
    }

    lookAt.copy(camTarget).addScaledVector(up, 1.1)

    const camLag = sprint ? CAM_LAG_RUN : CAM_LAG_WALK
    const upLag = sprint ? UP_LAG_RUN : UP_LAG_WALK
    const follow = 1 - Math.exp(-camLag * dt)
    const upFollow = 1 - Math.exp(-upLag * dt)

    if (sprint) {
      const alpha = Math.max(follow, RUN_CAM_SNAP)
      smoothedCam.current.lerp(camDesired, alpha)
      smoothedUp.current.lerp(up, Math.max(upFollow, RUN_CAM_SNAP)).normalize()
      smoothedLook.current.lerp(lookAt, alpha)
    } else {
      const alpha = Math.max(follow, WALK_CAM_MIN)
      smoothedCam.current.lerp(camDesired, alpha)
      smoothedUp.current.copy(up)
      smoothedLook.current.copy(lookAt)
    }

    camera.position.copy(smoothedCam.current)
    camera.up.copy(smoothedUp.current)
    camera.lookAt(smoothedLook.current)

    if (import.meta.env.DEV && typeof window !== 'undefined') {
      window.__camLag = smoothedCam.current.distanceTo(camDesired)
      window.__sprinting = sprint
      window.__pointerLocked = pointerSession.isLocked
      window.__pointerNeedsResume = pointerSession.needsResume
      if (!window.__prevCamPos) window.__prevCamPos = new THREE.Vector3()
      window.__camJitter = smoothedCam.current.distanceTo(window.__prevCamPos)
      window.__prevCamPos.copy(smoothedCam.current)
      if (!window.__smoothedCamPos) window.__smoothedCamPos = new THREE.Vector3()
      window.__smoothedCamPos.copy(smoothedCam.current)
      if (!sprint && wish.lengthSq() > 0) {
        window.__walkCamLagMax = Math.max(window.__walkCamLagMax ?? 0, window.__camLag)
        window.__walkCamJitterMax = Math.max(window.__walkCamJitterMax ?? 0, window.__camJitter)
      } else if (sprint) {
        window.__walkCamLagMax = 0
        window.__walkCamJitterMax = 0
      }
    }

    body.setLinvel({ x: wish.x, y: wish.y, z: wish.z }, true)
  })

  return (
    <>
      <RigidBody
        ref={bodyRef}
        type="dynamic"
        colliders={false}
        position={spawnPos}
        linearDamping={0}
        angularDamping={1}
        enabledRotations={[false, false, false]}
        gravityScale={0}
        canSleep={false}
        ccd
      >
        <BallCollider args={[COLLIDER_RADIUS]} restitution={0} friction={0} />
      </RigidBody>

      <group ref={characterRef}>
        <mesh position={[0, 0.55, 0]} castShadow={false}>
          <capsuleGeometry args={[0.28, 0.55, 4, 8]} />
          <meshStandardMaterial color="#5d8aa8" flatShading />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow={false}>
          <sphereGeometry args={[0.28, 10, 10]} />
          <meshStandardMaterial color="#f0d5c0" flatShading />
        </mesh>
      </group>
    </>
  )
}
