import { useGameStore } from '../store/store'
import QuestManager from '../managers/QuestManager'
import { COLLECTIBLES } from '../data/collectibles'
import { HINT_DEFS } from '../data/worldLayout'
import MinigameManager from '../managers/MinigameManager'
import { PLAY_BOUNDARY } from './pathBounds'
import { STORY_PATH } from '../data/worldLayout'
import { sampleAlongPath } from '../utils/pathSampler'
import { surfacePosition } from '../config/planet'
import * as THREE from 'three'

/**
 * DEV/QA 전용. 헤드리스 전체 사이클·엔딩 검증용.
 */
export function installQaHooks() {
  if (typeof window === 'undefined') return
  if (!import.meta.env.DEV) return

  window.__qa = {
    PLAY_BOUNDARY,

    hintReachability() {
      const line = sampleAlongPath(STORY_PATH, 2.5)
      const samples = line.map((s) => {
        const [x, y, z] = surfacePosition(s.lat, s.lon, 0)
        return new THREE.Vector3(x, y, z)
      })
      return HINT_DEFS.map((h) => {
        const p = new THREE.Vector3(...surfacePosition(h.lat, h.lon, 0))
        let best = Infinity
        for (const s of samples) best = Math.min(best, p.distanceTo(s))
        return {
          id: h.id,
          lat: h.lat,
          lon: h.lon,
          pathDist: Math.round(best * 10) / 10,
          reachable: best <= PLAY_BOUNDARY,
        }
      })
    },

    /**
     * 필수 퀘스트를 강제 완료하고 엔딩을 연다.
     * @param {{ hints?: number, minigameScore?: number }} opts
     */
    forceEnding(opts = {}) {
      const hintCount = Math.max(0, Math.min(HINT_DEFS.length, opts.hints ?? 2))
      const mailIds = COLLECTIBLES.map((c) => c.id)
      const hintIds = HINT_DEFS.slice(0, hintCount).map((h) => h.id)
      const qm = QuestManager.getInstance()
      qm.reset()
      qm.complete('q_follow_path')
      qm.complete('q_life_event')
      qm.setProgress('q_enter_building', mailIds.length)
      qm.setProgress('q_find_hints', Math.max(hintCount, 2))
      qm.complete('q_minigame')
      if (opts.minigameScore != null) {
        MinigameManager.getInstance().setScore('mg_boomsweeper', opts.minigameScore)
      }
      useGameStore.setState({
        collectedIds: mailIds,
        foundHintIds: hintIds,
        triggeredEventIds: ['evt_welcome', 'evt_life_prompt'],
        endingSeen: false,
        showEnding: false,
        endingSummary: null,
        activeMinigame: null,
        activeLetter: null,
        activeEvent: null,
        modalContent: null,
      })
      useGameStore.getState().checkEnding()
      const s = useGameStore.getState()
      return {
        showEnding: s.showEnding,
        branch: s.endingSummary?.branch ?? null,
        title: s.endingSummary?.title ?? null,
        stats: s.endingSummary?.stats ?? null,
      }
    },
  }
}
