import { useEffect, useMemo } from 'react'
import { useGameStore } from '../../store/store'
import WorldManager from '../../managers/WorldManager'
import { pathWorldPoints, ROAD_RADIUS, WALKWAY_RADIUS } from '../../utils/pathSampler'
import { buildSurfaceRibbon } from '../../utils/surfaceRibbon'

/** 차도 위로 살짝 올려 z-fighting을 피하고 턱처럼 보이게 한다. */
const ROAD_ALTITUDE = 0.05
const WALK_ALTITUDE = 0.14
const LINE_ALTITUDE = 0.08

/**
 * 스토리 경로의 차도와 양옆 인도.
 *
 * 표면에 붙는 띠로 만든다. 예전에는 TubeGeometry였는데, 튜브는 닫힌 원통이라
 * 플레이어를 반지름만큼 감싸서 화면이 통 안쪽 벽으로 가려졌다.
 */
export default function StoryPath() {
  const pathPhase = useGameStore((s) => s.pathPhase)

  const parts = useMemo(() => {
    const world = WorldManager.getInstance()
    world.pathPhase = pathPhase
    const center = pathWorldPoints(world.getActivePathPoints(), 0)
    if (center.length < 2) return null

    return {
      road: buildSurfaceRibbon(center, {
        inner: -ROAD_RADIUS,
        outer: ROAD_RADIUS,
        altitude: ROAD_ALTITUDE,
      }),
      walkLeft: buildSurfaceRibbon(center, {
        inner: ROAD_RADIUS,
        outer: WALKWAY_RADIUS,
        altitude: WALK_ALTITUDE,
      }),
      walkRight: buildSurfaceRibbon(center, {
        inner: -WALKWAY_RADIUS,
        outer: -ROAD_RADIUS,
        altitude: WALK_ALTITUDE,
      }),
      centerLine: buildSurfaceRibbon(center, {
        inner: -0.14,
        outer: 0.14,
        altitude: LINE_ALTITUDE,
      }),
    }
  }, [pathPhase])

  useEffect(
    () => () => {
      if (!parts) return
      Object.values(parts).forEach((g) => g?.dispose())
    },
    [parts],
  )

  if (!parts) return null
  const curved = pathPhase === 'curved'

  return (
    <group>
      <mesh geometry={parts.road} receiveShadow>
        <meshStandardMaterial
          color={curved ? '#4b5259' : '#565f68'}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>
      <mesh geometry={parts.centerLine}>
        <meshStandardMaterial color="#e8c33a" roughness={0.7} />
      </mesh>
      <mesh geometry={parts.walkLeft} receiveShadow>
        <meshStandardMaterial color="#a9b2b8" roughness={0.94} />
      </mesh>
      <mesh geometry={parts.walkRight} receiveShadow>
        <meshStandardMaterial color="#a9b2b8" roughness={0.94} />
      </mesh>
    </group>
  )
}
