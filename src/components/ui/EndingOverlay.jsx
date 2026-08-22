import { useEffect } from 'react'
import { useGameStore } from '../../store/store'
import { exitPointerLockSafe, requestCanvasPointerLock } from '../../systems/pointerSession'
import styles from './EndingOverlay.module.css'

/**
 * 필수 퀘스트 완료 시 엔딩 리캡.
 * 우표·힌트 팝업이 닫힌 뒤에만 표시한다.
 */
export default function EndingOverlay() {
  const showEnding = useGameStore((s) => s.showEnding)
  const endingSummary = useGameStore((s) => s.endingSummary)
  const dismissEnding = useGameStore((s) => s.dismissEnding)
  const restartJourney = useGameStore((s) => s.restartJourney)
  const score = useGameStore((s) => s.score)

  useEffect(() => {
    if (!showEnding) return undefined

    const unlock = () => exitPointerLockSafe()
    unlock()
    requestAnimationFrame(unlock)
    const t1 = window.setTimeout(unlock, 0)
    const t2 = window.setTimeout(unlock, 120)

    const root = document.documentElement
    const prevHtml = root.style.cursor
    const prevBody = document.body.style.cursor
    root.style.cursor = 'default'
    document.body.style.cursor = 'default'

    const canvas = document.querySelector('canvas')
    const prevCanvas = canvas?.style.cursor ?? ''
    if (canvas) canvas.style.cursor = 'default'

    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      root.style.cursor = prevHtml
      document.body.style.cursor = prevBody
      if (canvas) canvas.style.cursor = prevCanvas
    }
  }, [showEnding])

  if (!showEnding || !endingSummary) return null

  const { title, body, stats, branch } = endingSummary

  const continueExplore = () => {
    dismissEnding()
    requestCanvasPointerLock(document.querySelector('canvas'))
  }

  return (
    <div className={styles.wrap} role="dialog" aria-modal="true" aria-labelledby="ending-title">
      <div className={styles.card}>
        <p className={styles.kicker}>ENDING · {branch.toUpperCase()}</p>
        <h2 id="ending-title" className={styles.title}>
          {title}
        </h2>
        <p className={styles.body}>{body}</p>
        <ul className={styles.stats}>
          <li>
            실적 우편 {stats.mails}/{stats.mailTotal}
          </li>
          <li>
            숨겨진 힌트 {stats.hints}/{stats.hintTotal} (퀘스트 {stats.hintQuestTarget}개면 충분)
          </li>
          <li>미니게임 점수 합 {stats.minigameScore}</li>
          <li>탐험 점수 {score}</li>
        </ul>
        <p className={styles.note}>
          이 세계는 「텍스트 포트폴리오가 움직이게」 하려는 실험입니다. 실패 기록도 성공
          실적과 같은 우편으로 남습니다.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.btn}
            data-testid="ending-dismiss"
            onClick={continueExplore}
          >
            계속 탐방하기
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            data-testid="ending-restart"
            onClick={() => restartJourney()}
          >
            처음부터 재시작
          </button>
        </div>
      </div>
    </div>
  )
}
