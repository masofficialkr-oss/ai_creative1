/**
 * 전시/플레이 입력 세션.
 * useFrame·오버레이가 setState 없이 공유한다.
 */
export const pointerSession = {
  /** 게임플레이 중 락을 원함 (팝업 UI가 없을 때) */
  wantsLock: false,
  /** 현재 canvas에 포인터 락 활성 */
  isLocked: false,
  /** 이번 세션에서 한 번이라도 락에 성공 */
  hadLock: false,
  /** 의도치 않게 락이 풀려 클릭 재개가 필요 */
  needsResume: false,
}

export function resetPointerSession() {
  pointerSession.wantsLock = false
  pointerSession.isLocked = false
  pointerSession.hadLock = false
  pointerSession.needsResume = false
}

export function isGameplayBlocked(state) {
  return (
    !state.isStarted ||
    !!state.modalContent ||
    !!state.activeEvent ||
    !!state.activeMinigame ||
    !!state.activeLetter ||
    !!state.showMinigameTipBanner ||
    !!state.showMissionBrief ||
    !!state.showEnding
  )
}

export function syncPointerSession(state, canvas) {
  const blocked = isGameplayBlocked(state)
  pointerSession.wantsLock = !blocked
  pointerSession.isLocked = !!(canvas && document.pointerLockElement === canvas)
  if (pointerSession.isLocked) pointerSession.hadLock = true
  // 헤드리스/미지원 환경은 락이 한 번도 안 걸림 → 키보드 이동 허용
  // 실기기에서 락 후 Esc/이탈 시에만 재개 UI
  pointerSession.needsResume =
    pointerSession.wantsLock &&
    !pointerSession.isLocked &&
    !!state.isStarted &&
    pointerSession.hadLock
}

/**
 * 전시 키오스크용 전체화면. 사용자 제스처(클릭) 안에서 호출해야 한다.
 */
export async function enterExhibitFullscreen() {
  const root = document.documentElement
  if (document.fullscreenElement) return true
  try {
    if (root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: 'hide' })
      return true
    }
    const webkit = /** @type {HTMLElement & { webkitRequestFullscreen?: () => void }} */ (root)
    if (webkit.webkitRequestFullscreen) {
      webkit.webkitRequestFullscreen()
      return true
    }
  } catch {
    // 브라우저/권한 거부는 조용히 통과 — CSS viewport로 최대한 채움
  }
  return false
}

export function requestCanvasPointerLock(canvas) {
  if (!canvas || document.pointerLockElement === canvas) return
  try {
    const req = canvas.requestPointerLock?.({ unadjustedMovement: true })
    if (req && typeof req.then === 'function') req.catch(() => {})
  } catch {
    try {
      canvas.requestPointerLock?.()
    } catch {
      // ignore
    }
  }
}

export function exitPointerLockSafe() {
  if (!document.pointerLockElement) return
  try {
    document.exitPointerLock?.()
  } catch {
    // ignore
  }
}

/** 팝업·엔딩 등 UI가 마우스로 닫혀야 할 때 즉시 호출 */
export function releasePointerForOverlay() {
  exitPointerLockSafe()
}
