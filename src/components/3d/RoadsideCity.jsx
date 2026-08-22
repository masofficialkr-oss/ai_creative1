import { useEffect, useMemo } from 'react'
import InstancedProps from './InstancedProps'
import StreetLamps from './StreetLamps'
import BuildingColliders from './BuildingColliders'
import { ASSETS } from '../../config/assets'
import { getPreset } from '../../config/quality'
import { sampleStoryCorridor } from '../../utils/pathSampler'
import WorldManager from '../../managers/WorldManager'
import { useGameStore } from '../../store/store'

/**
 * 소품 종류 → 에셋.
 * paths가 여러 개면 variant로 골라 같은 종류 안에서도 모양이 섞인다.
 *
 * 크기는 밴드(pathSampler)가 간격에 맞춰 정한다. 여기서는 종류별 보정만 한다.
 *
 * 쓰는 에셋은 전부 격자 타일이라 바닥판(두께 약 0.06)이 붙어 있다. 그대로 두면
 * 풀밭 위에 얹힌 사각 패치로 보이므로, 나무·풀처럼 위에 얹힌 것만 보여야 하는
 * 종류는 sinkRatio로 판을 지면 아래에 묻는다.
 * 건물과 분수는 판이 기단 역할을 하므로 묻지 않는다.
 *
 * lights는 Kenney 도로+가로등 타일이 길을 이탈시켜 보여 폴 전용 StreetLamps로 렌더한다.
 */
const PLATE_THICKNESS = 0.075

const PROP_DEFS = {
  building: {
    paths: [
      ASSETS.models.buildings.smallA,
      ASSETS.models.buildings.smallB,
      ASSETS.models.buildings.smallC,
      ASSETS.models.buildings.smallD,
    ],
    headingOffset: Math.PI,
  },
  treeTall: { paths: [ASSETS.models.props.grassTreesTall], sinkRatio: PLATE_THICKNESS },
  tree: { paths: [ASSETS.models.props.grassTrees], sinkRatio: PLATE_THICKNESS },
  pavement: { paths: [ASSETS.models.props.pavement], sinkRatio: PLATE_THICKNESS * 0.4 },
  grass: { paths: [ASSETS.models.props.grass], sinkRatio: PLATE_THICKNESS },
  fountain: { paths: [ASSETS.models.props.fountain] },
}

/**
 * 스토리 로드 양옆을 도시 소품으로 채운다.
 * 같은 에셋을 쓰는 소품은 InstancedMesh 하나로 합쳐 드로우콜을 상수로 유지한다.
 */
export default function RoadsideCity() {
  const pathPhase = useGameStore((s) => s.pathPhase)
  const qualityTier = useGameStore((s) => s.qualityTier)
  const density = getPreset(qualityTier).propDensity

  const props = useMemo(() => {
    const world = WorldManager.getInstance()
    world.pathPhase = pathPhase
    return sampleStoryCorridor(world.path, { density })
  }, [pathPhase, density])

  const lampItems = useMemo(() => props.filter((p) => p.type === 'lights'), [props])

  const groups = useMemo(() => {
    const map = new Map()
    props.forEach((prop) => {
      if (prop.type === 'lights') return
      const def = PROP_DEFS[prop.type]
      if (!def) return
      const path = def.paths[prop.variant % def.paths.length]
      if (!path) return
      let group = map.get(path)
      if (!group) {
        group = {
          path,
          scaleMul: def.scaleMul ?? 1,
          headingOffset: def.headingOffset ?? 0,
          sinkRatio: def.sinkRatio ?? 0,
          items: [],
        }
        map.set(path, group)
      }
      group.items.push(prop)
    })
    return [...map.values()]
  }, [props])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    const byType = {}
    const byBand = {}
    props.forEach((p) => {
      byType[p.type] = (byType[p.type] ?? 0) + 1
      byBand[p.band] = (byBand[p.band] ?? 0) + 1
    })
    const missing = Object.keys(PROP_DEFS)
      .concat(['lights'])
      .filter((t) => !byType[t])
    console.info(
      '[RoadsideCity] props=%d groups=%d(+lamps) density=%s %s',
      props.length,
      groups.length,
      density,
      missing.length ? `MISSING: ${missing.join(', ')}` : '모든 종류 생성됨',
      { byType, byBand, lamps: lampItems.length },
    )
  }, [props, groups, density, lampItems.length])

  return (
    <group>
      {groups.map((group) => (
        <InstancedProps
          key={group.path}
          path={group.path}
          items={group.items}
          scaleMul={group.scaleMul}
          headingOffset={group.headingOffset}
          sinkRatio={group.sinkRatio}
        />
      ))}
      <StreetLamps items={lampItems} />
      <BuildingColliders items={props} />
    </group>
  )
}
