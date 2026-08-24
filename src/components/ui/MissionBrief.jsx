import { useGameStore } from '../../store/store'
import { requestCanvasPointerLock } from '../../systems/pointerSession'
import styles from './MissionBrief.module.css'

/**
 * 시작 직후 목표·우표 생김새 안내. FGT 「불친절」대응.
 */
export default function MissionBrief() {
  const show = useGameStore((s) => s.showMissionBrief)
  const isStarted = useGameStore((s) => s.isStarted)
  const dismiss = useGameStore((s) => s.dismissMissionBrief)

  if (!isStarted || !show) return null

  const onClose = () => {
    dismiss()
    window.requestAnimationFrame(() => {
      requestCanvasPointerLock(document.querySelector('canvas'))
    })
  }

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label="탐험 목표">
      <div className={styles.panel}>
        <p className={styles.kicker}>탐험 목표</p>
        <h2 className={styles.title}>우표를 모아 실적을 해금하세요</h2>
        <p className={styles.copy}>
          길을 따라가며 건물·벽 근처의 실적 우표를 찾습니다. 가까이 가서{' '}
          <strong>E</strong>로 우편을 여세요. 헤매면 <strong>G</strong>로 최근접 우표 안내를
          켜고 끕니다.
        </p>

        <div className={styles.shots}>
          <figure className={styles.shot}>
            <img
              src="/guide/stamp-location.png"
              alt="벽 근처에 붙은 우표 위치 예시"
              width={320}
              height={180}
            />
            <figcaption>1. 우표 위치 — 건물 벽에 붙어 있습니다</figcaption>
          </figure>
          <figure className={styles.shot}>
            <img
              src="/guide/stamp-letter-popup.png"
              alt="우표 획득 시 우편 팝업 예시"
              width={320}
              height={180}
            />
            <figcaption>2. 획득 시 — 이런 우편 팝업으로 실적이 열립니다</figcaption>
          </figure>
        </div>

        <button type="button" className={styles.cta} data-testid="mission-brief-close" onClick={onClose}>
          알겠습니다 · 탐험 시작
        </button>
      </div>
    </div>
  )
}
