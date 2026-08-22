import { useEffect, useState } from 'react'
import { useGameStore } from '../../store/store'
import {
  isGameplayBlocked,
  pointerSession,
  requestCanvasPointerLock,
} from '../../systems/pointerSession'
import styles from './PointerResume.module.css'

/**
 * 포인터 락이 의도치 않게 풀리면(OS 볼륨·브라우저 UI 등) 이동을 멈추고
 * 클릭 한 번으로 락을 복구한다. 브라우저는 재락에 사용자 제스처가 필요하다.
 */
export default function PointerResume() {
  const isStarted = useGameStore((s) => s.isStarted)
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!isStarted) {
      setShow(false)
      return undefined
    }
    const tick = () => {
      const state = useGameStore.getState()
      if (isGameplayBlocked(state)) {
        setShow(false)
        return
      }
      setShow(pointerSession.needsResume)
    }
    tick()
    const id = window.setInterval(tick, 120)
    document.addEventListener('pointerlockchange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('pointerlockchange', tick)
    }
  }, [isStarted])

  if (!show) return null

  const onResume = () => {
    const canvas = document.querySelector('canvas')
    requestCanvasPointerLock(canvas)
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="조작 재개">
      <button type="button" className={styles.btn} onClick={onResume} data-testid="pointer-resume">
        화면을 클릭해 계속하기
      </button>
      <p className={styles.hint}>마우스가 게임 밖으로 나가면 자동으로 멈춥니다</p>
    </div>
  )
}
