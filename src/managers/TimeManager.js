/**
 * HUD 시계 — 한국 표준시(Asia/Seoul) 실제 시각.
 * 가속 가상 시간이 아니라 벽시계를 쓴다.
 */
const SEOUL = 'Asia/Seoul'

const dateFmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: SEOUL,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const timeFmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: SEOUL,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

class TimeManager {
  constructor() {
    if (TimeManager._instance) return TimeManager._instance
    this.date = new Date()
    this.running = true
    this.listeners = new Set()
    this._lastMinuteKey = ''
    TimeManager._instance = this
  }

  static getInstance() {
    if (!TimeManager._instance) TimeManager._instance = new TimeManager()
    return TimeManager._instance
  }

  tick() {
    if (!this.running) return
    this.date = new Date()
    const key = this.formatDate() + this.formatTime()
    if (key === this._lastMinuteKey) return
    this._lastMinuteKey = key
    this.listeners.forEach((fn) => fn(this.date))
  }

  subscribe(fn) {
    this.listeners.add(fn)
    fn(this.date)
    return () => this.listeners.delete(fn)
  }

  formatDate() {
    const parts = dateFmt.formatToParts(this.date)
    const y = parts.find((p) => p.type === 'year')?.value ?? '0000'
    const m = parts.find((p) => p.type === 'month')?.value ?? '01'
    const d = parts.find((p) => p.type === 'day')?.value ?? '01'
    return `${y}.${m}.${d}`
  }

  formatTime() {
    const parts = timeFmt.formatToParts(this.date)
    const h = parts.find((p) => p.type === 'hour')?.value ?? '00'
    const min = parts.find((p) => p.type === 'minute')?.value ?? '00'
    return `${h}:${min}`
  }

  reset() {
    this.date = new Date()
    this._lastMinuteKey = ''
    this.listeners.forEach((fn) => fn(this.date))
  }
}

TimeManager._instance = null
export default TimeManager
