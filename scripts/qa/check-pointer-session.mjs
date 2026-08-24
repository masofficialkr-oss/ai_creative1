/**
 * 입력/포인터 세션 회귀용 단위 검사 (Node, DOM 없음).
 * 사용: node scripts/qa/check-pointer-session.mjs
 */
import assert from 'node:assert/strict'

function isGameplayBlocked(state) {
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

function sync(state, locked, hadLock) {
  const wantsLock = !isGameplayBlocked(state)
  const nextHad = hadLock || locked
  const needsResume = wantsLock && !locked && !!state.isStarted && nextHad
  return { wantsLock, needsResume, hadLock: nextHad }
}

const playing = {
  isStarted: true,
  modalContent: null,
  activeEvent: null,
  activeMinigame: null,
  activeLetter: null,
  showMinigameTipBanner: false,
  showMissionBrief: false,
}

assert.equal(isGameplayBlocked(playing), false)
assert.deepEqual(sync(playing, true, false), {
  wantsLock: true,
  needsResume: false,
  hadLock: true,
})
// 헤드리스: 락 한 번도 없음 → 재개 UI 없이 키보드 허용
assert.deepEqual(sync(playing, false, false), {
  wantsLock: true,
  needsResume: false,
  hadLock: false,
})
// 실기기: 락 후 해제 → 재개 필요
assert.deepEqual(sync(playing, false, true), {
  wantsLock: true,
  needsResume: true,
  hadLock: true,
})

assert.equal(
  isGameplayBlocked({ ...playing, modalContent: { title: 'x' } }),
  true,
)
assert.equal(
  isGameplayBlocked({ ...playing, showMinigameTipBanner: true }),
  true,
)
assert.equal(
  isGameplayBlocked({ ...playing, showMissionBrief: true }),
  true,
)
assert.deepEqual(sync({ ...playing, activeLetter: { id: 1 } }, false, true), {
  wantsLock: false,
  needsResume: false,
  hadLock: true,
})

assert.equal(isGameplayBlocked({ ...playing, isStarted: false }), true)

console.log('OK  pointer-session rules')
