/**
 * 기기 등급별 품질 프리셋
 *
 * 전시/시연 환경에서는 자동 판정에 의존하지 말고 FORCED_TIER를 지정해
 * 고정하는 것이 권장 방식이다.
 */

export const QUALITY_PRESETS = {
  low: {
    label: '저사양',
    dpr: [0.7, 1],
    shadows: false,
    shadowMapSize: 512,
    propDensity: 0.5,
    envIntensity: 0.7,
    fillLight: false,
  },
  medium: {
    label: '표준',
    dpr: [1, 1.25],
    shadows: true,
    shadowMapSize: 1024,
    propDensity: 0.62,
    envIntensity: 0.85,
    fillLight: true,
  },
  high: {
    label: '고품질',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    propDensity: 0.72,
    envIntensity: 1,
    fillLight: true,
  },
}

/** 판정 전 초기값. 보수적으로 시작해 감지 후 올린다. */
export const INITIAL_TIER = 'medium'

/** 전시용 고정값. 심사/시연은 예산 준수가 우선이므로 low로 고정한다. */
export const FORCED_TIER = 'low'

export function getPreset(tier) {
  return QUALITY_PRESETS[tier] ?? QUALITY_PRESETS[INITIAL_TIER]
}

/**
 * detect-gpu 티어(0~3)를 프리셋 이름으로 변환.
 * 티어 0은 WebGL 불가 / 블랙리스트 / 15fps 미만을 뜻한다.
 */
function presetFromGpuTier(gpuTier) {
  if (gpuTier >= 3) return 'high'
  if (gpuTier === 2) return 'medium'
  return 'low'
}

/**
 * 기기 등급 판정. 실패해도 절대 throw하지 않고 안전한 기본값을 돌려준다.
 * @returns {Promise<{tier: string, gpu: string, reason: string, unsupported: boolean}>}
 */
export async function detectQualityTier() {
  if (FORCED_TIER) {
    return { tier: FORCED_TIER, gpu: 'forced', reason: 'FORCED', unsupported: false }
  }

  try {
    const { getGPUTier } = await import('@pmndrs/detect-gpu')
    const result = await getGPUTier()
    return {
      tier: presetFromGpuTier(result.tier ?? 0),
      gpu: result.gpu ?? 'unknown',
      reason: result.type ?? 'BENCHMARK',
      unsupported: result.tier === 0,
    }
  } catch {
    return { tier: INITIAL_TIER, gpu: 'unknown', reason: 'DETECT_FAILED', unsupported: false }
  }
}
