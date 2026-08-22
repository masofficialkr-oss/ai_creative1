import { useEffect, useState } from 'react'
import { useGameStore } from '../../store/store'
import { guideTarget } from '../../systems/guideTarget'
import { COLLECTIBLE_TOTAL } from '../../data/collectibles'
import styles from './GuideHud.module.css'

/**
 * 상단 최근접 우표/힌트 길안내. G키로 토글.
 */
export default function GuideHud() {
  const showGuide = useGameStore((s) => s.showGuide)
  const isStarted = useGameStore((s) => s.isStarted)
  const activeLetter = useGameStore((s) => s.activeLetter)
  const activeEvent = useGameStore((s) => s.activeEvent)
  const collectedIds = useGameStore((s) => s.collectedIds)
  const [snap, setSnap] = useState(() => ({ ...guideTarget, distLabel: '' }))

  useEffect(() => {
    if (!showGuide || !isStarted) return undefined
    const id = window.setInterval(() => {
      setSnap({
        active: guideTarget.active,
        mode: guideTarget.mode,
        title: guideTarget.title,
        distance: guideTarget.distance,
        screenX: guideTarget.screenX,
        screenY: guideTarget.screenY,
        onScreen: guideTarget.onScreen,
        distLabel: Number.isFinite(guideTarget.distance)
          ? `${Math.round(guideTarget.distance)}u`
          : '',
      })
    }, 120)
    return () => window.clearInterval(id)
  }, [showGuide, isStarted])

  if (!isStarted || !showGuide || activeLetter || activeEvent) return null

  const stampsDone = collectedIds.length >= COLLECTIBLE_TOTAL
  if (!snap.active) {
    return (
      <div className={stampsDone ? styles.bannerHint : styles.banner} role="status">
        {stampsDone ? '필수 안내 완료 · 선택 탐험 가능' : '우표 수집 완료'}
      </div>
    )
  }

  const angle = Math.atan2(snap.screenX, Math.max(0.05, snap.screenY))
  const hintMode = snap.mode === 'hint'
  const arcadeMode = snap.mode === 'arcade'
  const modeLabel = arcadeMode ? '게임' : hintMode ? '힌트' : '우표'
  const bannerClass = hintMode || arcadeMode ? styles.bannerHint : styles.banner

  return (
    <div className={styles.wrap}>
      <div className={bannerClass} role="status">
        <span className={styles.arrow} style={{ transform: `rotate(${angle}rad)` }}>
          ▲
        </span>
        <span className={styles.dist}>{snap.distLabel}</span>
        <span className={styles.modeTag}>{modeLabel}</span>
        {!snap.onScreen && <span className={styles.hint}>화면 밖</span>}
      </div>
    </div>
  )
}
