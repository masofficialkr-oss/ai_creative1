import * as THREE from 'three'
import { surfacePosition } from '../config/planet'
import { COLLECTIBLES, COLLECTIBLE_TOTAL } from '../data/collectibles'
import { LANDMARK_DEFS, HINT_DEFS, STORY_PATH } from '../data/worldLayout'
import MinigameManager from '../managers/MinigameManager'
import QuestManager from '../managers/QuestManager'
import { HINT_QUEST_TARGET } from './ending'
import { stampInteractionArray } from './stampPose'
import { roadFacingHeading } from '../utils/pathSampler'

/** @deprecated use STAMP_SURFACE_ALTITUDE from stampPose */
export const GUIDE_MAIL_ALTITUDE = 0.15
export const GUIDE_HINT_ALTITUDE = 1.4
export const GUIDE_ARCADE_ALTITUDE = 1.6

/**
 * G 안내 우선순위:
 * 1) 미수집 우표 → 2) 퀘스트용 힌트 → 3) 미니게임 스테이션 → 완료
 */
export const guideTarget = {
  active: false,
  mode: null,
  id: null,
  title: '',
  distance: Infinity,
  position: new THREE.Vector3(),
  /** 접선 평면 목표 방향 (정규화) */
  tangentDir: new THREE.Vector3(0, 0, 1),
  /**
   * HUD ^ 회전(rad). 카메라 시야 기준.
   * 0 = 화면 위, +π/2 = 화면 오른쪽, -π/2 = 왼쪽.
   * CSS `rotate(hudAngle rad)` — 양수=시계방향과 일치 (부호 반전 금지).
   */
  hudAngle: 0,
  screenX: 0,
  screenY: 0,
  onScreen: false,
}

const landmarkById = new Map(LANDMARK_DEFS.map((l) => [l.id, l]))
const _to = new THREE.Vector3()
const _ndc = new THREE.Vector3()
const _up = new THREE.Vector3()
const _camUp = new THREE.Vector3()
const _camRight = new THREE.Vector3()
const _camFwd = new THREE.Vector3()
const _camRot = new THREE.Matrix4()

function projectToScreen(camera) {
  _ndc.copy(guideTarget.position).project(camera)
  guideTarget.onScreen = Math.abs(_ndc.x) <= 1.05 && Math.abs(_ndc.y) <= 1.05 && _ndc.z < 1
  guideTarget.screenX = THREE.MathUtils.clamp(_ndc.x, -1, 1)
  guideTarget.screenY = THREE.MathUtils.clamp(_ndc.y, -1, 1)
}

/**
 * 3D 바늘용 접선 방향 + HUD용 카메라 시야 각도.
 * HUD는 화면에서 목표가 보이는 방향(좌/우/상/하)을 가리킨다.
 * @param {THREE.Vector3} playerPos
 * @param {THREE.Camera} camera
 * @param {THREE.Vector3} [fallbackFwd]
 */
export function updateGuideDirection(playerPos, camera, fallbackFwd) {
  _up.copy(playerPos).normalize()
  _to.copy(guideTarget.position).sub(playerPos)
  _to.addScaledVector(_up, -_to.dot(_up))
  if (_to.lengthSq() < 1e-8) {
    if (fallbackFwd && fallbackFwd.lengthSq() > 1e-8) {
      guideTarget.tangentDir.copy(fallbackFwd).normalize()
    }
  } else {
    guideTarget.tangentDir.copy(_to).normalize()
  }

  // 카메라 시야 평면: +X 오른쪽, +Y 위, -Z 전방 (Three.js)
  _camRot.extractRotation(camera.matrixWorld)
  _camRight.setFromMatrixColumn(_camRot, 0).normalize()
  _camUp.setFromMatrixColumn(_camRot, 1).normalize()
  _camFwd.setFromMatrixColumn(_camRot, 2).normalize().multiplyScalar(-1)

  _to.copy(guideTarget.position).sub(camera.position)
  let sx = _to.dot(_camRight)
  let sy = _to.dot(_camUp)
  const sz = _to.dot(_camFwd)
  if (sz < 0) {
    sx = -sx
    sy = -sy
  }
  if (sx * sx + sy * sy < 1e-10) {
    guideTarget.hudAngle = 0
    return
  }
  guideTarget.hudAngle = Math.atan2(sx, sy)
}

function clearGuide() {
  guideTarget.active = false
  guideTarget.mode = null
  guideTarget.id = null
  guideTarget.title = ''
  guideTarget.distance = Infinity
  guideTarget.hudAngle = 0
}

function pickNearest(list, playerPos, getPose) {
  let best = null
  let bestDist = Infinity
  for (const item of list) {
    const pose = getPose(item)
    if (!pose) continue
    _to.fromArray(pose)
    const d = playerPos.distanceTo(_to)
    if (d < bestDist) {
      bestDist = d
      best = item
      guideTarget.position.copy(_to)
    }
  }
  return { best, bestDist }
}

/**
 * @param {THREE.Vector3} playerPos
 * @param {THREE.Camera} camera
 * @param {string[]} collectedIds
 * @param {string[]} foundHintIds
 * @param {boolean} enabled
 * @param {THREE.Vector3} [fallbackFwd]
 */
export function updateGuideTarget(
  playerPos,
  camera,
  collectedIds,
  foundHintIds,
  enabled,
  fallbackFwd,
) {
  if (!enabled) {
    clearGuide()
    return
  }

  const stampsDone = collectedIds.length >= COLLECTIBLE_TOTAL
  const hintQuestDone =
    foundHintIds.length >= HINT_QUEST_TARGET ||
    QuestManager.getInstance().quests.find((q) => q.id === 'q_find_hints')?.done
  const minigameDone = QuestManager.getInstance().quests.find((q) => q.id === 'q_minigame')?.done

  let mode = 'mail'
  let best = null
  let bestDist = Infinity

  if (!stampsDone) {
    const pick = pickNearest(
      COLLECTIBLES.filter((item) => !collectedIds.includes(item.id)),
      playerPos,
      (item) => {
        const lm = landmarkById.get(item.id)
        if (!lm) return null
        const heading = roadFacingHeading(lm.lat, lm.lon, STORY_PATH)
        return stampInteractionArray(lm.lat, lm.lon, heading)
      },
    )
    best = pick.best
    bestDist = pick.bestDist
    mode = 'mail'
  } else if (!hintQuestDone) {
    const pick = pickNearest(
      HINT_DEFS.filter((h) => !foundHintIds.includes(h.id)),
      playerPos,
      (h) => surfacePosition(h.lat, h.lon, GUIDE_HINT_ALTITUDE),
    )
    best = pick.best
    bestDist = pick.bestDist
    mode = 'hint'
  } else if (!minigameDone) {
    const pick = pickNearest(MinigameManager.getInstance().getAll(), playerPos, (g) =>
      surfacePosition(g.lat, g.lon, GUIDE_ARCADE_ALTITUDE),
    )
    best = pick.best
    bestDist = pick.bestDist
    mode = 'arcade'
  }

  if (!best) {
    clearGuide()
    return
  }

  guideTarget.active = true
  guideTarget.mode = mode
  guideTarget.id = best.id
  guideTarget.title =
    mode === 'arcade' ? best.title || '미니게임' : best.title || ''
  guideTarget.distance = bestDist
  updateGuideDirection(playerPos, camera, fallbackFwd)
  projectToScreen(camera)
}
