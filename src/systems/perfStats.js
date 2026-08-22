/**
 * 렌더 루프에서 갱신되는 성능 지표.
 *
 * React 상태가 아니므로 매 프레임 써도 리렌더가 발생하지 않는다.
 * UI는 일정 간격으로 폴링해서 읽는다.
 */
export const perfStats = {
  fps: 0,
  frameMs: 0,
  calls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  programs: 0,
}

// 헤드리스 QA 하네스(scripts/qa)가 렌더 지표를 읽는 통로.
// 프로덕션 빌드에서는 노출하지 않는다.
if (import.meta.env?.DEV && typeof window !== 'undefined') {
  window.__perfStats = perfStats
}

/** 성능 예산. 이 값을 넘으면 UI가 경고색으로 표시한다. */
export const PERF_BUDGET = {
  calls: { good: 100, warn: 500 },
  triangles: { good: 1_000_000, warn: 1_500_000 },
  frameMs: { good: 16.6, warn: 33.3 },
}

export function budgetLevel(key, value) {
  const b = PERF_BUDGET[key]
  if (!b) return 'good'
  if (value <= b.good) return 'good'
  if (value <= b.warn) return 'warn'
  return 'bad'
}
