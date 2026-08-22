import { useEffect } from 'react'
import { useGameStore } from '../../store/store'
import { requestCanvasPointerLock } from '../../systems/pointerSession'
import styles from './LetterMail.module.css'

function closeAndRelock(closeLetter) {
  closeLetter()
  requestCanvasPointerLock(document.querySelector('canvas'))
}

/**
 * 실적 발견 시 뜨는 우편 팝업.
 * 닫으면 우측 수집함에 우표로 등록된다.
 */
export default function LetterMail() {
  const letter = useGameStore((s) => s.activeLetter)
  const closeLetter = useGameStore((s) => s.closeLetter)

  useEffect(() => {
    if (!letter) return undefined
    const onKey = (e) => {
      if (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'Space') {
        e.preventDefault()
        closeAndRelock(closeLetter)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [letter, closeLetter])

  if (!letter) return null

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="letter-title">
      <div className={styles.envelope}>
        <div className={styles.stamp} style={{ background: letter.stampColor }}>
          {letter.stamp}
        </div>
        <p className={styles.postmark}>{letter.date}</p>
        <h2 id="letter-title" className={styles.title}>
          {letter.title}
        </h2>
        <div className={styles.rule} />
        <p className={styles.body}>{letter.text}</p>
        <p className={styles.footer}>실적 우편이 수집함에 등록됩니다</p>
        <button
          type="button"
          className={styles.close}
          onClick={() => closeAndRelock(closeLetter)}
        >
          봉투 닫기
        </button>
      </div>
    </div>
  )
}
