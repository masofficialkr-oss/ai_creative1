import { useGameStore } from '../../store/store'
import { COLLECTIBLES, COLLECTIBLE_TOTAL } from '../../data/collectibles'
import styles from './CollectionTray.module.css'

/**
 * 우측 수집함.
 * 찾은 실적은 우표로 쌓이고, 카운트는 숫자만 (예: 6/9).
 */
export default function CollectionTray() {
  const isStarted = useGameStore((s) => s.isStarted)
  const collectedIds = useGameStore((s) => s.collectedIds)
  const activeLetter = useGameStore((s) => s.activeLetter)
  const activeEvent = useGameStore((s) => s.activeEvent)
  const openCollectedLetter = useGameStore((s) => s.openCollectedLetter)

  if (!isStarted || activeLetter || activeEvent) return null

  return (
    <aside className={styles.tray} aria-label="실적 수집함">
      <div className={styles.count}>
        <span className={styles.found}>{collectedIds.length}</span>
        <span className={styles.slash}>/</span>
        <span className={styles.total}>{COLLECTIBLE_TOTAL}</span>
      </div>
      <ul className={styles.slots}>
        {COLLECTIBLES.map((item) => {
          const got = collectedIds.includes(item.id)
          return (
            <li key={item.id}>
              <button
                type="button"
                className={got ? styles.stamp : styles.empty}
                style={got ? { background: item.stampColor } : undefined}
                disabled={!got}
                title={got ? item.title : '미발견'}
                onClick={() => got && openCollectedLetter(item.id)}
              >
                {got ? item.stamp : '·'}
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
