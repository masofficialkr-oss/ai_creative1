import { create } from 'zustand'
import WorldManager from '../managers/WorldManager'
import WeatherManager from '../managers/WeatherManager'
import TimeManager from '../managers/TimeManager'
import QuestManager from '../managers/QuestManager'
import { INITIAL_TIER } from '../config/quality'
import { getCollectible } from '../data/collectibles'
import { audioManager } from '../systems/audio/audioManager'
import { areAllQuestsDone, buildEndingSummary } from '../systems/ending'
import { releasePointerForOverlay } from '../systems/pointerSession'

function releaseEndingPointer() {
  releasePointerForOverlay()
}

function hasBlockingOverlay(state) {
  return (
    !!state.modalContent ||
    !!state.activeLetter ||
    !!state.activeEvent ||
    !!state.activeMinigame ||
    !!state.showMissionBrief
  )
}

export const useGameStore = create((set, get) => ({
  isStarted: false,
  setStarted: (isStarted) => {
    if (isStarted) {
      WorldManager.getInstance().resetRuntime()
      QuestManager.getInstance().reset()
      TimeManager.getInstance().reset()
    }
    set({
      isStarted,
      pathPhase: 'straight',
      activeEvent: null,
      triggeredEventIds: [],
      foundHintIds: [],
      collectedIds: [],
      activeLetter: null,
      showKeyHelp: true,
      showGuide: true,
      showMissionBrief: !!isStarted,
      score: 0,
      coins: 0,
      collectedCoinIds: [],
      activeMinigame: null,
      interactHint: null,
      minigameTipSeen: false,
      showMinigameTipBanner: false,
      showEnding: false,
      endingSeen: false,
      endingSummary: null,
      pendingEnding: false,
    })
  },

  isWorldReady: false,
  loadProgress: 0,
  setWorldReady: (isWorldReady) => set({ isWorldReady }),

  isInteractable: false,
  interactHint: null,
  setInteractable: (isInteractable, hint = null) =>
    set({
      isInteractable,
      interactHint: isInteractable ? hint : null,
    }),

  minigameTipSeen: false,
  showMinigameTipBanner: false,
  showMinigameTip: () => {
    releasePointerForOverlay()
    set({ minigameTipSeen: true, showMinigameTipBanner: true })
  },
  dismissMinigameTip: () => set({ showMinigameTipBanner: false }),

  modalContent: null,
  openModal: (modalContent) => {
    releasePointerForOverlay()
    set({
      modalContent,
      isInteractable: false,
      interactHint: null,
      activeEvent: null,
      activeLetter: null,
    })
  },
  closeModal: () => {
    set({ modalContent: null })
    get().flushPendingEnding()
  },

  collectedIds: [],
  activeLetter: null,
  collectRecord: (id) => {
    const item = getCollectible(id)
    if (!item) return false
    const already = get().collectedIds.includes(id)
    const collectedIds = already ? get().collectedIds : [...get().collectedIds, id]
    if (!already) {
      audioManager.playSfx('placeA')
      QuestManager.getInstance().setProgress('q_enter_building', collectedIds.length)
    }
    releasePointerForOverlay()
    set({
      collectedIds,
      activeLetter: item,
      isInteractable: false,
      interactHint: null,
      modalContent: null,
      activeEvent: null,
      score: already ? get().score : get().score + 50,
    })
    return true
  },
  openCollectedLetter: (id) => {
    const item = getCollectible(id)
    if (!item || !get().collectedIds.includes(id)) return
    releasePointerForOverlay()
    set({ activeLetter: item, isInteractable: false, interactHint: null })
  },
  closeLetter: () => {
    set({ activeLetter: null })
    get().flushPendingEnding()
  },

  pathPhase: 'straight',
  setPathPhase: (pathPhase) => {
    const world = WorldManager.getInstance()
    world.pathPhase = pathPhase
    if (pathPhase === 'curved') world.unlockCurvedPath()
    set({ pathPhase })
  },

  activeEvent: null,
  triggeredEventIds: [],
  triggerEvent: (eventDef) => {
    const world = WorldManager.getInstance()
    if (world.hasTriggeredEvent(eventDef.id)) return false
    world.markEventTriggered(eventDef.id)

    const patch = {
      activeEvent: { id: eventDef.id, title: eventDef.title, body: eventDef.body },
      triggeredEventIds: [...get().triggeredEventIds, eventDef.id],
    }

    if (eventDef.unlockPathPhase === 'curved') {
      world.unlockCurvedPath()
      patch.pathPhase = 'curved'
    }

    releasePointerForOverlay()
    set(patch)
    return true
  },
  dismissEvent: () => {
    set({ activeEvent: null })
    get().flushPendingEnding()
  },

  foundHintIds: [],
  collectHint: (hint) => {
    const world = WorldManager.getInstance()
    if (world.hasUnlockedHint(hint.id)) return false
    world.unlockHint(hint.id)
    const foundHintIds = [...get().foundHintIds, hint.id]
    QuestManager.getInstance().setProgress('q_find_hints', foundHintIds.length)
    releasePointerForOverlay()
    set({
      foundHintIds,
      modalContent: { title: hint.title, text: hint.text },
      isInteractable: false,
      interactHint: null,
    })
    return true
  },

  score: 0,
  coins: 0,
  collectedCoinIds: [],
  addScore: (n) => set({ score: get().score + n }),
  collectCoin: (id) => {
    if (get().collectedCoinIds.includes(id)) return
    const collectedCoinIds = [...get().collectedCoinIds, id]
    QuestManager.getInstance().setProgress('q_collect_gold', collectedCoinIds.length)
    set({
      coins: get().coins + 1,
      score: get().score + 10,
      collectedCoinIds,
    })
  },

  activeMinigame: null,
  openMinigame: (activeMinigame) => {
    releasePointerForOverlay()
    set({
      activeMinigame,
      isInteractable: false,
      interactHint: null,
      activeEvent: null,
      showMinigameTipBanner: false,
    })
  },
  closeMinigame: () => {
    set({ activeMinigame: null })
    get().flushPendingEnding()
  },

  showEnding: false,
  endingSeen: false,
  endingSummary: null,
  pendingEnding: false,
  checkEnding: () => {
    const state = get()
    if (state.showEnding || state.endingSeen || !state.isStarted) return
    if (!areAllQuestsDone()) {
      if (state.pendingEnding) set({ pendingEnding: false })
      return
    }
    const summary = buildEndingSummary(state)
    if (hasBlockingOverlay(state)) {
      set({ pendingEnding: true, endingSummary: summary })
      return
    }
    releaseEndingPointer()
    set({
      showEnding: true,
      pendingEnding: false,
      endingSummary: summary,
    })
  },
  flushPendingEnding: () => {
    const state = get()
    if (!state.pendingEnding || state.showEnding || state.endingSeen) return
    if (hasBlockingOverlay(state)) return
    releaseEndingPointer()
    set({
      showEnding: true,
      pendingEnding: false,
      endingSummary: state.endingSummary ?? buildEndingSummary(state),
    })
  },
  dismissEnding: () => set({ showEnding: false, endingSeen: true, pendingEnding: false }),
  restartJourney: () => {
    releaseEndingPointer()
    window.location.reload()
  },

  weather: 'clear',
  setWeather: (weather) => set({ weather }),
  cycleWeather: () => {
    const next = WeatherManager.getInstance().cycle()
    set({ weather: next })
    return next
  },

  showKeyHelp: true,
  toggleKeyHelp: () => set({ showKeyHelp: !get().showKeyHelp }),

  showGuide: true,
  toggleGuide: () => {
    const next = !get().showGuide
    set({ showGuide: next })
    if (import.meta.env.DEV && typeof window !== 'undefined') {
      window.__showGuide = next
    }
  },

  showMissionBrief: false,
  dismissMissionBrief: () => set({ showMissionBrief: false }),

  qualityTier: INITIAL_TIER,
  qualityReason: 'PENDING',
  qualityUnsupported: false,
  applyQuality: ({ tier, reason, unsupported }) =>
    set({ qualityTier: tier, qualityReason: reason, qualityUnsupported: unsupported }),

  showPerf: import.meta.env.DEV,
  togglePerf: () => set({ showPerf: !get().showPerf }),

  cameraMode: 'thirdPerson',
  setCameraMode: (cameraMode) => set({ cameraMode }),
}))
