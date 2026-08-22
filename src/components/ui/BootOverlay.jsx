import { useGameStore } from '../../store/store'
import {
  enterExhibitFullscreen,
  requestCanvasPointerLock,
} from '../../systems/pointerSession'
import { audioManager } from '../../systems/audio/audioManager'
import styles from './BootOverlay.module.css'

/**
 * 시작 안내 / 로딩 오버레이.
 * CTA 클릭 = 사용자 제스처 → 전체화면 + 포인터 락을 여기서 건다.
 */
export default function BootOverlay() {
  const isStarted = useGameStore((s) => s.isStarted)
  const isWorldReady = useGameStore((s) => s.isWorldReady)
  const loadProgress = useGameStore((s) => s.loadProgress)
  const setStarted = useGameStore((s) => s.setStarted)

  if (isStarted) return null

  const pct = Math.round(Math.min(1, Math.max(0, loadProgress)) * 100)

  const onEnter = async () => {
    audioManager.unlock()
    await enterExhibitFullscreen()
    setStarted(true)
    // 같은 클릭 제스처로 캔버스 락 시도 (추가 클릭 불필요)
    window.requestAnimationFrame(() => {
      requestCanvasPointerLock(document.querySelector('canvas'))
    })
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.panel}>
        <p className={styles.brand}>갈림길 탐험</p>
        <h1 className={styles.title}>실패와 성공의 갈림길</h1>
        <p className={styles.copy}>
          실패와 성공의 갈림길을 따라, 텍스트 실적이 우편으로 살아납니다.
          이 세계는 사람과 AI가 같이 쌓은 포트폴리오입니다. G로 우표를 찾고, E로
          우편을 여세요. 길을 벗어나면 도시 경계에서 막히고, 한 바퀴 돌면 시작점으로
          돌아옵니다.
        </p>
        {!isWorldReady && (
          <p className={styles.hint} aria-live="polite">
            월드 로딩 {pct}%
          </p>
        )}
        <button
          type="button"
          className={styles.cta}
          data-testid="start-cta"
          disabled={!isWorldReady}
          onClick={onEnter}
        >
          {isWorldReady ? '길에 들어서기' : '월드 준비 중…'}
        </button>
        <p className={styles.hint}>
          <strong>W A S D</strong> 이동 · <strong>Shift</strong> 달리기 ·{' '}
          <strong>마우스</strong> 시점 · <strong>E</strong> 상호작용 · <strong>G</strong> 우표 안내
        </p>
        <p className={styles.hint}>
          전시: 시작 시 자동 전체화면·마우스 고정. 팝업이 뜨면 커서가 열리고, 닫으면 다시
          고정됩니다.
        </p>
      </div>
    </div>
  )
}
