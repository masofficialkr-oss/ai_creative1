import { useGameStore } from '../../store/store'
import styles from './Crosshair.module.css'

/**
 * 상호작용 표시.
 *
 * 3인칭에서는 조준할 대상이 없다. 십자선을 항상 띠우면 주인공 머리를 가리는
 * 장식이 될 뿐이다. 상호작용 가능한 순간에만 고리를 띠워 시선을 유도한다.
 */
export default function Crosshair() {
  const isStarted = useGameStore((s) => s.isStarted)
  const isInteractable = useGameStore((s) => s.isInteractable)
  const modalContent = useGameStore((s) => s.modalContent)
  const activeEvent = useGameStore((s) => s.activeEvent)
  const activeLetter = useGameStore((s) => s.activeLetter)

  if (!isStarted || !isInteractable || modalContent || activeEvent || activeLetter) return null

  return <div className={styles.reticle} aria-hidden="true" />
}
