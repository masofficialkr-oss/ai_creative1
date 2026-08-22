import {
  EVENT_DEFS,
  HINT_DEFS,
  LANDMARK_DEFS,
  STORY_PATH,
  WORLD_SCALE,
} from '../data/worldLayout'

class WorldManager {
  constructor() {
    if (WorldManager._instance) return WorldManager._instance

    this.scale = WORLD_SCALE
    this.path = STORY_PATH
    this.landmarks = LANDMARK_DEFS
    this.events = EVENT_DEFS
    this.hints = HINT_DEFS
    this.pathPhase = 'straight'
    this.triggeredEvents = new Set()
    this.unlockedHints = new Set()

    WorldManager._instance = this
  }

  static getInstance() {
    if (!WorldManager._instance) WorldManager._instance = new WorldManager()
    return WorldManager._instance
  }

  resetRuntime() {
    this.pathPhase = 'straight'
    this.triggeredEvents.clear()
    this.unlockedHints.clear()
  }

  getLandmark(id) {
    return this.landmarks.find((item) => item.id === id) ?? null
  }

  getHint(id) {
    return this.hints.find((item) => item.id === id) ?? null
  }

  getActivePathPoints() {
    if (this.pathPhase === 'curved' || this.pathPhase === 'all') return this.path
    return this.path.filter(
      (p) => p.phase === 'straight' || p.id === 'curve_1' || p.id === 'life_prompt',
    )
  }

  unlockCurvedPath() {
    this.pathPhase = 'curved'
  }

  markEventTriggered(id) {
    this.triggeredEvents.add(id)
  }

  hasTriggeredEvent(id) {
    return this.triggeredEvents.has(id)
  }

  unlockHint(id) {
    this.unlockedHints.add(id)
  }

  hasUnlockedHint(id) {
    return this.unlockedHints.has(id)
  }
}

WorldManager._instance = null
export default WorldManager
