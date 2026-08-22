import * as THREE from 'three'
import { surfacePosition } from '../config/planet'
import { COLLECTIBLES, COLLECTIBLE_TOTAL } from '../data/collectibles'
import { LANDMARK_DEFS, HINT_DEFS } from '../data/worldLayout'
import MinigameManager from '../managers/MinigameManager'
import QuestManager from '../managers/QuestManager'
import { HINT_QUEST_TARGET } from './ending'

/**
 * G 안내 우선순위:
 * 1) 미수집 우표 → 2) 퀘스트용 힌트(2개 미만) → 3) 미니게임 스테이션 → 완료
 * 힌트 전부 강제하지 않는다 (엔딩 분기용 선택 탐험).
 */
export const guideTarget = {
  active: false,
  mode: null,
  id: null,
  title: '',
  distance: Infinity,
  position: new THREE.Vector3(),
  screenX: 0,
  screenY: 0,
  onScreen: false,
}

const landmarkById = new Map(LANDMARK_DEFS.map((l) => [l.id, l]))
const _to = new THREE.Vector3()
const _ndc = new THREE.Vector3()

function projectToScreen(camera) {
  _ndc.copy(guideTarget.position).project(camera)
  guideTarget.onScreen = Math.abs(_ndc.x) <= 1.05 && Math.abs(_ndc.y) <= 1.05 && _ndc.z < 1
  guideTarget.screenX = THREE.MathUtils.clamp(_ndc.x, -1, 1)
  guideTarget.screenY = THREE.MathUtils.clamp(_ndc.y, -1, 1)
}

function clearGuide() {
  guideTarget.active = false
  guideTarget.mode = null
  guideTarget.id = null
  guideTarget.title = ''
  guideTarget.distance = Infinity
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
 */
export function updateGuideTarget(playerPos, camera, collectedIds, foundHintIds, enabled) {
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
        return lm ? surfacePosition(lm.lat, lm.lon, 2.2) : null
      },
    )
    best = pick.best
    bestDist = pick.bestDist
    mode = 'mail'
  } else if (!hintQuestDone) {
    const pick = pickNearest(
      HINT_DEFS.filter((h) => !foundHintIds.includes(h.id)),
      playerPos,
      (h) => surfacePosition(h.lat, h.lon, 1.4),
    )
    best = pick.best
    bestDist = pick.bestDist
    mode = 'hint'
  } else if (!minigameDone) {
    const pick = pickNearest(MinigameManager.getInstance().getAll(), playerPos, (g) =>
      surfacePosition(g.lat, g.lon, 1.6),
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
  projectToScreen(camera)
}
