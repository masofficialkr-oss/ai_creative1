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
   * HUD ▲ 회전(rad). 0 = 카메라 전방(화면 위).
   * CSS rotate에는 -hudAngle 을 쓴다 (수학 CCW vs CSS CW).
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
const _fwd = new THREE.Vector3()
const _right = new THREE.Vector3()
const _camFwd = new THREE.Vector3()

function projectToScreen(camera) {
  _ndc.copy(guideTarget.position).project(camera)
  guideTarget.onScreen = Math.abs(_ndc.x) <= 1.05 && Math.abs(_ndc.y) <= 1.05 && _ndc.z < 1
  guideTarget.screenX = THREE.MathUtils.clamp(_ndc.x, -1, 1)
  guideTarget.screenY = THREE.MathUtils.clamp(_ndc.y, -1, 1)
}

/**
 * 접선 방향 + 카메라 기준 HUD 각도.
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
    guideTarget.hudAngle = 0
    return
  }
  _to.normalize()
  guideTarget.tangentDir.copy(_to)

  // HUD ▲는 화면(카메라) 기준 — 3D 바늘(tangentDir)과 분리
  camera.getWorldDirection(_camFwd)
  _fwd.copy(_camFwd).addScaledVector(_up, -_camFwd.dot(_up))
  if (_fwd.lengthSq() < 1e-8 && fallbackFwd && fallbackFwd.lengthSq() > 1e-8) {
    _fwd.copy(fallbackFwd).addScaledVector(_up, -fallbackFwd.dot(_up))
  }
  if (_fwd.lengthSq() < 1e-8) {
    guideTarget.hudAngle = 0
    return
  }
  _fwd.normalize()
  _right.copy(_fwd).cross(_up).normalize()
  const x = _to.dot(_right)
  const z = _to.dot(_fwd)
  guideTarget.hudAngle = Math.atan2(x, z)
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
