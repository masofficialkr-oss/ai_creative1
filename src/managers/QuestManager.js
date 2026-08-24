/**
 * 퀘스트 매니저 (싱글톤)
 */
import { COIN_TOTAL } from '../data/coins.js'

class QuestManager {
  constructor() {
    if (QuestManager._instance) return QuestManager._instance
    this.quests = [
      {
        id: 'q_follow_path',
        title: '길을 따라가기',
        description: '보도를 따라 전진하며 이야기를 진행하세요.',
        done: false,
      },
      {
        id: 'q_life_event',
        title: '삶의 갈림길',
        description: '「정강현의 삶을 알아볼까요?」 이벤트를 확인해 주세요.',
        done: false,
      },
      {
        id: 'q_enter_building',
        title: '실적 우편 수집',
        description: '길가 실적을 발견해 우편을 모으세요.',
        done: false,
        progress: 0,
        target: 9,
      },
      {
        id: 'q_collect_gold',
        title: '골드 획득',
        description: '길가 금색 코인을 모으세요.',
        done: false,
        progress: 0,
        target: COIN_TOTAL,
        optional: true,
      },
      {
        id: 'q_find_hints',
        title: '숨겨진 힌트',
        description: '보라색 힌트를 2개 이상 찾으세요. (전부 필수는 아님)',
        done: false,
        progress: 0,
        target: 2,
      },
      {
        id: 'q_minigame',
        title: '미니게임 도전',
        description: '길가 게임기(아케이드)에서 미니게임을 플레이하세요.',
        done: false,
      },
    ]
    this.listeners = new Set()
    QuestManager._instance = this
  }

  static getInstance() {
    if (!QuestManager._instance) QuestManager._instance = new QuestManager()
    return QuestManager._instance
  }

  reset() {
    this.quests.forEach((q) => {
      q.done = false
      if ('progress' in q) q.progress = 0
    })
    this.emit()
  }

  complete(id) {
    const q = this.quests.find((item) => item.id === id)
    if (!q || q.done) return
    q.done = true
    this.emit()
  }

  setProgress(id, value) {
    const q = this.quests.find((item) => item.id === id)
    if (!q) return
    q.progress = value
    if (q.target && q.progress >= q.target) q.done = true
    this.emit()
  }

  getActive() {
    return this.quests.filter((q) => !q.done)
  }

  subscribe(fn) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  emit() {
    this.listeners.forEach((fn) => fn(this.quests))
  }
}

QuestManager._instance = null
export default QuestManager
