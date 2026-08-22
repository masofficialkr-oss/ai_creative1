import { useGameStore } from '../../store/store'
import { requestCanvasPointerLock } from '../../systems/pointerSession'
import styles from './EventBanner.module.css'

/**
 * 스토리 이벤트 연출 배너
 */
export default function EventBanner() {
  const activeEvent = useGameStore((s) => s.activeEvent)
  const dismissEvent = useGameStore((s) => s.dismissEvent)

  if (!activeEvent) return null

  return (
    <div className={styles.wrap} role="dialog" aria-modal="true">
      <div className={styles.card}>
        <p className={styles.kicker}>EVENT</p>
        <h2 className={styles.title}>{activeEvent.title}</h2>
        <p className={styles.body}>{activeEvent.body}</p>
        <button
          type="button"
          className={styles.btn}
          onClick={() => {
            dismissEvent()
            requestCanvasPointerLock(document.querySelector('canvas'))
          }}
        >
          계속하기
        </button>
      </div>
    </div>
  )
}
