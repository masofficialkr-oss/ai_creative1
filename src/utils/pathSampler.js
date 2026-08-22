import * as THREE from 'three'
import { PLANET_RADIUS, surfacePosition } from '../config/planet'

/** 위도 1도에 해당하는 월드 유닛. 배치 간격을 실제 크기로 다루기 위해 필요하다. */
const UNITS_PER_DEGREE = (PLANET_RADIUS * Math.PI) / 180

const toDegrees = (units) => units / UNITS_PER_DEGREE

/**
 * 결정적 정수 해시.
 *
 * 종류 선택 / 배치 확률 / 회전 / 크기가 서로 상관되지 않도록
 * 한 해시의 서로 다른 비트 구간을 나눠 쓴다.
 * (이전 구현은 (index*7+si*13)%10 과 (index+si)%2 가 같은 홀짝 패턴을
 *  공유해서 홀수 번호 종류가 전부 탈락했다.)
 */
function hash32(n) {
  let x = n | 0
  x ^= 61
  x ^= x >>> 16
  x = (x + (x << 3)) | 0
  x ^= x >>> 4
  x = Math.imul(x, 0x27d4eb2d)
  x ^= x >>> 15
  return x >>> 0
}

/** 차도 튜브 반경과 인도 반경. StoryPath 지오메트리와 맞춰야 한다. */
export const ROAD_RADIUS = 3.2
export const WALKWAY_RADIUS = 4.6

/**
 * 도로 단면 밴드.
 *
 * 쓰는 Kenney 타일은 전부 풋프린트 1x1, 피벗이 바닥(Y=0)이다
 * (scripts/measure-glb.mjs 실측). 따라서 scale이 곧 타일 폭이고,
 * 반폭은 scale/2다.
 *
 * 밴드는 서로 침범하지 않게 반폭을 더해 쌓는다.
 *   walk  안쪽 끝 ≈ 6.4 - 1.6 = 4.8  (인도 4.6 바로 바깥)
 *   street 안쪽 끝 ≈ 8.6 - 1.8 = 6.8
 *   verge 안쪽 끝 ≈ 12.2 - 2.0 = 10.2
 *   block 안쪽 끝 ≈ 17.4 - 4.5 = 12.9
 *
 * spacing >= scale 이어야 진행 방향으로도 파고들지 않는다.
 * seamless 밴드는 타일이 이어붙어 연속된 인도가 되도록 크기를 흔들지 않는다.
 */
const BANDS = [
  // 인도 바로 바깥: 가로등(폴). 충돌 반경만 scale로 쓴다.
  {
    id: 'walk',
    lateral: 5.35,
    spacing: 14,
    scale: 1.15,
    keep: 0.9,
    seamless: false,
    weights: [
      ['lights', 78],
      ['grass', 22],
    ],
  },
  // 건물 열 — 작게·도로를 향해. 가로수보다 먼저 놓아 밀리지 않게 한다
  {
    id: 'block',
    lateral: 14.2,
    spacing: 7.0,
    scale: 4.4,
    keep: 0.8,
    seamless: false,
    weights: [
      ['building', 82],
      ['treeTall', 10],
      ['grass', 8],
    ],
  },
  // 가로수 열 — 상용 거리감의 핵심
  {
    id: 'street',
    lateral: 8.6,
    spacing: 5.2,
    scale: 3.6,
    keep: 0.96,
    seamless: false,
    weights: [
      ['tree', 55],
      ['treeTall', 45],
    ],
  },
  // 녹지 완충
  {
    id: 'verge',
    lateral: 11.4,
    spacing: 4.4,
    scale: 3.6,
    keep: 0.78,
    seamless: false,
    weights: [
      ['tree', 40],
      ['treeTall', 28],
      ['grass', 32],
    ],
  },
  {
    id: 'outer',
    lateral: 24,
    spacing: 14,
    scale: 4.2,
    keep: 0.36,
    seamless: false,
    weights: [
      ['building', 58],
      ['treeTall', 32],
      ['grass', 10],
    ],
  },
  // 더 먼 림
  {
    id: 'rim',
    lateral: 36,
    spacing: 18,
    scale: 5.2,
    keep: 0.28,
    seamless: false,
    weights: [
      ['building', 40],
      ['treeTall', 60],
    ],
  },
]

/**
 * 광장(분수).
 *
 * 가중 추첨에 섞으면 확률이 낮아 밀도를 내리는 순간 0개가 된다.
 * 랜드마크는 확률이 아니라 고정 간격으로 배치해야 한다.
 */
const PLAZA_SPACING = 150
const PLAZA_LATERAL = 15
const PLAZA_SCALE = 6.5
/** 광장 주변에서 건물 밴드를 비우는 반경 */
const PLAZA_CLEARANCE = 9

/**
 * 이웃 소품 허용 근접도.
 *
 * 타일이 정확히 맞닿는 경우(중심거리 == 폭)는 통과시키고, 그보다 파고드는
 * 경우만 거부하도록 1보다 살짝 작게 둔다.
 */
const PACKING_TOLERANCE = 0.92

/** 인도 띠와 소품 사이에 두는 여유. 0이면 측정 오차만큼 겹쳐 보인다. */
const CURB_MARGIN = 0.15

/**
 * 종류별 방향 규칙.
 * along = 도로와 나란히, across = 도로를 향해(건물 정면)
 *
 * 전부 격자 타일이라 임의 각도로 돌리면 대각선 폭이 1.41배가 되어 이웃과
 * 겹치고 바닥면이 z-fighting을 일으킨다. 그래서 90도 단위만 허용한다.
 */
const FACING = {
  pavement: 'along',
  // 암이 도로를 향하도록 across
  lights: 'across',
  building: 'across',
  tree: 'along',
  treeTall: 'along',
  grass: 'along',
  fountain: 'along',
}

/** 90도 단위 회전을 허용하는 종류. 가로등은 줄을 맞춰야 하므로 제외한다. */
const QUARTER_TURN_TYPES = new Set(['pavement', 'grass', 'tree', 'treeTall', 'fountain'])

function pickWeighted(weights, roll) {
  let total = 0
  for (let i = 0; i < weights.length; i += 1) total += weights[i][1]
  let acc = roll % total
  for (let i = 0; i < weights.length; i += 1) {
    if (acc < weights[i][1]) return weights[i][0]
    acc -= weights[i][1]
  }
  return weights[0][0]
}

/**
 * 경로를 일정한 월드 거리 간격으로 걸으며 위치와 진행 방향을 뽑는다.
 *
 * 위/경도를 평면처럼 다루되 경도는 cos(lat)로 보정해 호길이 기준을 유지한다.
 *
 * @param {Array<{lat:number, lon:number, phase?:string}>} pathPoints
 * @param {number} spacingUnits 샘플 간 월드 거리
 */
export function sampleAlongPath(pathPoints, spacingUnits) {
  const spacingDeg = toDegrees(spacingUnits)
  const out = []
  let carry = 0

  for (let i = 0; i < pathPoints.length - 1; i += 1) {
    const a = pathPoints[i]
    const b = pathPoints[i + 1]
    let dLon = b.lon - a.lon
    if (dLon > 180) dLon -= 360
    if (dLon < -180) dLon += 360
    const dLat = b.lat - a.lat

    const cosLat = Math.max(0.2, Math.cos(THREE.MathUtils.degToRad((a.lat + b.lat) / 2)))
    const segDeg = Math.hypot(dLat, dLon * cosLat)
    if (segDeg <= 1e-6) continue

    // 호길이 기준 진행 방향 (north, east 성분)
    const tangentHeading = Math.atan2((dLon * cosLat) / segDeg, dLat / segDeg)

    let travelled = carry
    while (travelled < segDeg) {
      const t = travelled / segDeg
      out.push({
        lat: a.lat + dLat * t,
        lon: a.lon + dLon * t,
        tangentHeading,
        cosLat,
        phase: b.phase || a.phase || 'straight',
      })
      travelled += spacingDeg
    }
    carry = travelled - segDeg
  }

  return out
}

/**
 * 진행 방향 기준 측면으로 밀어낸 위/경도.
 * side > 0이면 왼쪽, < 0이면 오른쪽.
 */
function offsetLaterally(sample, lateralUnits, side) {
  const lateralDeg = toDegrees(lateralUnits) * Math.sign(side)
  // 진행 방향의 왼쪽 법선 (호길이 공간)
  const nLat = -Math.sin(sample.tangentHeading)
  const nLon = Math.cos(sample.tangentHeading)
  return {
    lat: sample.lat + nLat * lateralDeg,
    lon: sample.lon + (nLon * lateralDeg) / sample.cosLat,
  }
}

/** 두 위/경도 사이의 대략적인 표면 거리(월드 유닛). */
function arcDistance(aLat, aLon, bLat, bLon) {
  let dLon = bLon - aLon
  if (dLon > 180) dLon -= 360
  if (dLon < -180) dLon += 360
  const cosLat = Math.max(0.2, Math.cos(THREE.MathUtils.degToRad((aLat + bLat) / 2)))
  return Math.hypot(bLat - aLat, dLon * cosLat) * UNITS_PER_DEGREE
}

/**
 * 중심선까지의 최단 거리를 재는 함수를 만든다.
 *
 * 측면 오프셋은 세그먼트별 법선으로 계산하므로 곡선 안쪽이나 꺾이는 지점에서
 * 오프셋이 서로 수렴해 의도보다 도로에 가까워진다. 배치 후 실측해서
 * 걸러내는 편이 확실하다.
 */
function makeRoadClearance(pathPoints) {
  // 간격이 넓으면 세그먼트 중간에서 실제보다 멀게 측정된다.
  // scripts/verify-corridor.mjs는 더 촘촘히 재므로 여기서도 촘촘해야 결과가 맞는다.
  const line = sampleAlongPath(pathPoints, 0.7)
  return (lat, lon) => {
    let best = Infinity
    for (let i = 0; i < line.length; i += 1) {
      const d = arcDistance(lat, lon, line[i].lat, line[i].lon)
      if (d < best) best = d
    }
    return best
  }
}

/** 스토리 비트마다 쉼표 역할을 하는 광장을 고정 간격으로 배치한다. */
function samplePlazas(pathPoints) {
  return sampleAlongPath(pathPoints, PLAZA_SPACING).map((sample, index) => {
    const side = index % 2 === 0 ? 1 : -1
    const { lat, lon } = offsetLaterally(sample, PLAZA_LATERAL, side)
    return {
      id: `plaza-${index}`,
      type: 'fountain',
      lat,
      lon,
      heading: sample.tangentHeading + side * (Math.PI / 2),
      scale: PLAZA_SCALE,
      variant: 0,
      band: 'plaza',
      phase: sample.phase,
    }
  })
}

/**
 * 스토리 경로 양옆에 배치할 소품을 생성한다.
 *
 * 간격은 에셋 실제 폭 기준이므로 소품이 서로 파고들지 않는다.
 *
 * @param {Array<{lat:number, lon:number, phase?:string}>} pathPoints
 * @param {object} options
 * @param {number} options.density 0~1. 품질 프리셋에 따라 전체 밀도를 줄인다
 * @returns {Array<{id:string, type:string, lat:number, lon:number, heading:number,
 *   scale:number, variant:number, band:string, phase:string}>}
 */
export function sampleStoryCorridor(pathPoints, { density = 1 } = {}) {
  const plazas = samplePlazas(pathPoints)
  const clearanceOf = makeRoadClearance(pathPoints)
  const props = [...plazas]

  /**
   * 이미 놓인 소품과 파고드는지 검사한다.
   *
   * 곡선 안쪽에서는 측면으로 밀어낸 만큼 진행 방향 간격이 압축되므로
   * spacing만 맞춰도 겹친다. 실측 거리로 거르는 수밖에 없다.
   */
  const collides = (lat, lon, scale) =>
    props.some(
      (p) =>
        arcDistance(lat, lon, p.lat, p.lon) < (scale + p.scale) * 0.5 * PACKING_TOLERANCE,
    )

  // 안쪽 밴드부터 처리해 인도가 가로수·건물보다 우선권을 갖게 한다.
  BANDS.forEach((band, bandIndex) => {
    const samples = sampleAlongPath(pathPoints, band.spacing)

    samples.forEach((sample, index) => {
      for (const side of [1, -1]) {
        const h = hash32(bandIndex * 2654435 + index * 131 + (side > 0 ? 0 : 7919))

        const keepRoll = ((h >>> 20) % 1000) / 1000
        if (keepRoll >= band.keep * density) continue

        const type = pickWeighted(band.weights, h % 4096)
        const { lat, lon } = offsetLaterally(sample, band.lateral, side)

        // 이어붙는 밴드는 크기를 흔들면 틈과 겹침이 생긴다.
        const scale = band.seamless ? band.scale : band.scale * (0.92 + ((h >>> 2) % 100) / 625)

        // 타일 안쪽 끝이 인도 띠를 침범하지 않아야 한다. 흔들린 실제 크기로 재야
        // 한다. 밴드 기준 크기로 재면 커진 개체가 인도를 파고든다.
        if (clearanceOf(lat, lon) < WALKWAY_RADIUS + scale * 0.5 + CURB_MARGIN) continue
        if (plazas.some((p) => arcDistance(lat, lon, p.lat, p.lon) < PLAZA_CLEARANCE)) continue
        if (collides(lat, lon, scale)) continue

        const quarter = QUARTER_TURN_TYPES.has(type) ? ((h >>> 14) % 4) * (Math.PI / 2) : 0
        const heading =
          FACING[type] === 'across'
            ? sample.tangentHeading + side * (Math.PI / 2)
            : sample.tangentHeading + quarter

        props.push({
          id: `${band.id}-${index}-${side > 0 ? 'l' : 'r'}`,
          type,
          lat,
          lon,
          heading,
          scale,
          variant: (h >>> 9) % 4,
          band: band.id,
          phase: sample.phase,
        })
      }
    })
  })

  return props
}

/**
 * 위/경도에서 가장 가까운 도로 샘플을 찾아
 * 도로를 바라보는 heading(across)을 계산한다.
 */
export function roadFacingHeading(lat, lon, pathPoints) {
  const line = sampleAlongPath(pathPoints, 1.2)
  let best = null
  let bestDist = Infinity
  for (let i = 0; i < line.length; i += 1) {
    const d = arcDistance(lat, lon, line[i].lat, line[i].lon)
    if (d < bestDist) {
      bestDist = d
      best = line[i]
    }
  }
  if (!best) return 0

  // 도로 중심 → 건물 쪽 측면 부호
  const left = offsetLaterally(best, 1, 1)
  const dLeft = arcDistance(lat, lon, left.lat, left.lon)
  const right = offsetLaterally(best, 1, -1)
  const dRight = arcDistance(lat, lon, right.lat, right.lon)
  const side = dLeft <= dRight ? 1 : -1
  return best.tangentHeading + side * (Math.PI / 2)
}

export function pathWorldPoints(pathPoints, altitude = 0.14) {
  const out = []
  for (let i = 0; i < pathPoints.length - 1; i += 1) {
    const a = pathPoints[i]
    const b = pathPoints[i + 1]
    let dLon = b.lon - a.lon
    if (dLon > 180) dLon -= 360
    if (dLon < -180) dLon += 360
    const steps = 20
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps
      const lat = THREE.MathUtils.lerp(a.lat, b.lat, t)
      const lon = a.lon + dLon * t
      out.push(new THREE.Vector3(...surfacePosition(lat, lon, altitude)))
    }
  }
  return out
}
