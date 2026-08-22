import { useEffect } from 'react'
import { useGameStore } from '../../store/store'
import {
  exitPointerLockSafe,
  isGameplayBlocked,
  syncPointerSession,
} from '../../systems/pointerSession'

/**
 * 팝업·엔딩이 뜨면 포인터 락을 풀어 마우스 커서로 버튼을 누를 수 있게 한다.
 */
export default function OverlayPointerSync() {
  const blocked = useGameStore((s) => isGameplayBlocked(s))

  useEffect(() => {
    const canvas = document.querySelector('canvas')
    if (blocked) exitPointerLockSafe()
    syncPointerSession(useGameStore.getState(), canvas)
  }, [blocked])

  return null
}
