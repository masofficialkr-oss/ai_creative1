import { useEffect, useState } from 'react'
import { useGameStore } from '../../store/store'
import { guideTarget } from '../../systems/guideTarget'
import { COLLECTIBLE_TOTAL } from '../../data/collectibles'
import styles from './GuideHud.module.css'

/**
 * 상단 최근접 우표/힌트 길안내. G키로 토글.
 * 각도는 guideTarget.hudAngle (접선·카메라 기준) — NDC atan2 사용 금지.
 */
export default function GuideHud() {
  const showGuide = useGameStore((s) => s.showGuide)
  const isStarted = useGameStore((s) => s.isStarted)
  const activeLetter = useGameStore((s) => s.activeLetter)
  const activeEvent = useGameStore((s) => s.activeEvent)
  const showMissionBrief = useGameStore((s) => s.showMissionBrief)
  const collectedIds = useGameStore((s) => s.collectedIds)
  const [snap, setSnap] = useState(() => ({
    active: false,
    mode: null,
    title: '',
    distance: Infinity,
    hudAngle: 0,
    onScreen: false,
    distLabel: '',
  }))

  useEffect(() => {
    if (!showGuide || !isStarted) return undefined
    const id = window.setInterval(() => {
      setSnap({
        active: guideTarget.active,
        mode: guideTarget.mode,
        title: guideTarget.title,
        distance: guideTarget.distance,
        hudAngle: guideTarget.hudAngle,
        onScreen: guideTarget.onScreen,
        distLabel: Number.isFinite(guideTarget.distance)
          ? `${Math.round(guideTarget.distance)}u`
          : '',
      })
    }, 120)
    return () => window.clearInterval(id)
  }, [showGuide, isStarted])

  if (!isStarted || !showGuide || activeLetter || activeEvent || showMissionBrief) return null

  const stampsDone = collectedIds.length >= COLLECTIBLE_TOTAL
  if (!snap.active) {
    return (
      <div className={stampsDone ? styles.bannerHint : styles.banner} role="status">
        {stampsDone ? '필수 안내 완료 · 선택 탐험 가능' : '우표 수집 완료'}
      </div>
    )
  }

  const hintMode = snap.mode === 'hint'
  const arcadeMode = snap.mode === 'arcade'
  const modeLabel = arcadeMode ? '게임' : hintMode ? '힌트' : '우표'
  const bannerClass = hintMode || arcadeMode ? styles.bannerHint : styles.banner

  return (
    <div className={styles.wrap}>
      <div className={bannerClass} role="status">
        <span
          className={styles.arrow}
          style={{ transform: `rotate(${-snap.hudAngle}rad)` }}
          aria-hidden
        >
          <svg viewBox="0 0 12 12" width="14" height="14" aria-hidden>
            <path
              d="M2 8.5 L6 3.5 L10 8.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className={styles.dist}>{snap.distLabel}</span>
        <span className={styles.modeTag}>{modeLabel}</span>
        {snap.title ? <span className={styles.title}>{snap.title}</span> : null}
        {!snap.onScreen && <span className={styles.hint}>화면 밖</span>}
      </div>
    </div>
  )
}
