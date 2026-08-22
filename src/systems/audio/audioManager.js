import { Howl, Howler } from 'howler'
import { ASSETS, hasAsset } from '../../config/assets'

const cache = new Map()
const BGM_IDS = Object.keys(ASSETS.audio.bgm)

let activeBgmId = null

function getOrCreate(key, url, options = {}) {
  if (!hasAsset(url)) return null
  if (cache.has(key)) return cache.get(key)

  const sound = new Howl({
    src: [url],
    volume: options.volume ?? 1,
    loop: options.loop ?? false,
    html5: options.html5 ?? false,
    preload: true,
  })
  cache.set(key, sound)
  return sound
}

function resolveBgmId({ isStarted, showEnding, weather }) {
  if (!isStarted) return null
  if (showEnding) return 'ending'
  if (weather === 'rain') return 'rainy'
  return 'default'
}

export const audioManager = {
  unlock() {
    const ctx = Howler.ctx
    if (ctx?.state === 'suspended') ctx.resume()
  },

  playBgm(id) {
    const url = ASSETS.audio.bgm[id]
    const sound = getOrCreate(`bgm:${id}`, url, { loop: true, volume: 0.28, html5: true })
    if (!sound) return
    if (!sound.playing()) sound.play()
    activeBgmId = id
  },

  stopBgm(id) {
    cache.get(`bgm:${id}`)?.stop()
    if (activeBgmId === id) activeBgmId = null
  },

  stopAllBgm() {
    for (const id of BGM_IDS) cache.get(`bgm:${id}`)?.stop()
    activeBgmId = null
  },

  syncBgm({ isStarted, showEnding, weather }) {
    const next = resolveBgmId({ isStarted, showEnding, weather })
    if (!next) {
      this.stopAllBgm()
      return
    }
    if (next === activeBgmId) {
      const sound = cache.get(`bgm:${next}`)
      if (sound && !sound.playing()) sound.play()
      return
    }
    for (const id of BGM_IDS) {
      if (id !== next) cache.get(`bgm:${id}`)?.stop()
    }
    this.playBgm(next)
  },

  playSfx(id) {
    const url = ASSETS.audio.sfx[id]
    const sound = getOrCreate(`sfx:${id}`, url, { volume: 0.65 })
    sound?.play()
  },

  playFrogCroak() {
    const ctx = Howler.ctx
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()
    const now = ctx.currentTime
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
    gain.connect(ctx.destination)

    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.22)
    osc.connect(gain)
    osc.start(now)
    osc.stop(now + 0.3)

    const osc2 = ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(280, now + 0.05)
    osc2.frequency.exponentialRampToValueAtTime(110, now + 0.32)
    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(0.0001, now)
    g2.gain.exponentialRampToValueAtTime(0.12, now + 0.06)
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
    osc2.connect(g2)
    g2.connect(ctx.destination)
    osc2.start(now + 0.04)
    osc2.stop(now + 0.36)
  },

  playVoice(id) {
    const url = ASSETS.audio.voice[id]
    const sound = getOrCreate(`voice:${id}`, url, { volume: 1, html5: true })
    sound?.play()
  },

  setMuted(muted) {
    Howler.mute(muted)
  },

  setMasterVolume(volume) {
    Howler.volume(volume)
  },
}
