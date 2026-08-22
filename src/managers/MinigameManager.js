/**
 * 미니게임 매니저 (싱글톤)
 * embed = public/games 동일 오리진 iframe (별도 서버 불필요)
 */
class MinigameManager {
  constructor() {
    if (MinigameManager._instance) return MinigameManager._instance
    this.games = [
      {
        id: 'mg_boomsweeper',
        title: 'BoomSweeper',
        description: '직접 만든 지뢰찾기 — 스테이션에서 바로 플레이',
        lat: 11.2,
        lon: 28,
        type: 'embed',
        src: '/games/boomsweeper/index.html',
      },
      {
        id: 'mg_fakeout',
        title: 'Fake-out!',
        description: '하드코어 점프 맵 라이트 — ←→ 이동, Space 점프',
        lat: 11.2,
        lon: 34,
        type: 'embed',
        src: '/games/fakeout/index.html',
      },
    ]
    this.scores = {}
    this.listeners = new Set()
    MinigameManager._instance = this
  }

  static getInstance() {
    if (!MinigameManager._instance) MinigameManager._instance = new MinigameManager()
    return MinigameManager._instance
  }

  getAll() {
    return this.games
  }

  setScore(id, score) {
    const prev = this.scores[id] ?? 0
    this.scores[id] = Math.max(prev, score)
    this.emit()
  }

  getScore(id) {
    return this.scores[id] ?? 0
  }

  subscribe(fn) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  emit() {
    this.listeners.forEach((fn) => fn(this.scores))
  }
}

MinigameManager._instance = null
export default MinigameManager
