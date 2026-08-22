import { useEffect, useState } from 'react'
import { useGameStore } from '../../store/store'
import MinigameManager from '../../managers/MinigameManager'
import { audioManager } from '../../systems/audio/audioManager'
import { requestCanvasPointerLock } from '../../systems/pointerSession'
import styles from './MinigameModal.module.css'

function EmbedGame({ src, gameId, onScore }) {
  useEffect(() => {
    const onMsg = (event) => {
      const data = event.data
      if (!data || data.type !== 'minigame-score') return
      if (data.gameId && data.gameId !== gameId) return
      onScore(Number(data.score) || 0)
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [gameId, onScore])

  return (
    <iframe
      className={styles.embed}
      title="minigame"
      src={src}
      allow="gamepad *"
    />
  )
}

export default function MinigameModal() {
  const activeMinigame = useGameStore((s) => s.activeMinigame)
  const closeMinigame = useGameStore((s) => s.closeMinigame)
  const addScore = useGameStore((s) => s.addScore)
  const [lastScore, setLastScore] = useState(null)

  useEffect(() => {
    setLastScore(null)
  }, [activeMinigame?.id])

  if (!activeMinigame) return null

  const finish = (score) => {
    MinigameManager.getInstance().setScore(activeMinigame.id, score)
    addScore(score)
    setLastScore(score)
    audioManager.playSfx('toggle')
  }

  return (
    <div className={styles.wrap} role="dialog" aria-modal="true">
      <div className={`${styles.card} ${activeMinigame.type === 'embed' ? styles.cardWide : ''}`}>
        <p className={styles.kicker}>MINIGAME</p>
        <h2>{activeMinigame.title}</h2>
        <p className={styles.desc}>{activeMinigame.description}</p>
        {lastScore != null && (
          <p className={styles.scoreLine}>기록 점수 +{lastScore}</p>
        )}

        {activeMinigame.type === 'embed' && activeMinigame.src && (
          <EmbedGame src={activeMinigame.src} gameId={activeMinigame.id} onScore={finish} />
        )}

        <button
          type="button"
          className={styles.close}
          onClick={() => {
            closeMinigame()
            requestCanvasPointerLock(document.querySelector('canvas'))
          }}
        >
          닫고 탐험 계속
        </button>
      </div>
    </div>
  )
}
