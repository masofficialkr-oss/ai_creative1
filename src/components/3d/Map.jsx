import { Suspense, useMemo } from 'react'
import { RigidBody } from '@react-three/rapier'
import { ASSETS } from '../../config/assets'
import { PLANET_RADIUS } from '../../config/planet'
import { CAMPUS_DEFS, FOUNTAIN_SPOTS } from '../../data/worldLayout'
import { roadFacingHeading } from '../../utils/pathSampler'
import ModelSlot from './ModelSlot'
import LandmarkBuilding from './landmarks/LandmarkBuilding'
import StoryPath from './StoryPath'
import RoadsideCity from './RoadsideCity'
import WorldManager from '../../managers/WorldManager'
import AmbientLife from './AmbientLife'
import ExternalModel from './ExternalModel'
import { Fountain } from './decor/CityProps'

function GlobeGround() {
  return (
    <RigidBody type="fixed" colliders="ball" friction={1.7} restitution={0}>
      <mesh receiveShadow>
        <sphereGeometry args={[PLANET_RADIUS, 128, 96]} />
        <meshStandardMaterial color="#4f8f4a" roughness={0.88} metalness={0.05} />
      </mesh>
    </RigidBody>
  )
}

/**
 * 행성 지형·도로·랜드마크.
 * 컴포넌트 이름을 Map으로 두면 본문에서 new Map()이 자기 자신을 가리켜
 * 스택 오버플로가 난다.
 */
export default function WorldMap() {
  const world = WorldManager.getInstance()
  const landmarkHeadings = useMemo(() => {
    const headings = new globalThis.Map()
    for (const lm of world.landmarks) {
      headings.set(lm.id, roadFacingHeading(lm.lat, lm.lon, world.path))
    }
    for (const lm of CAMPUS_DEFS) {
      headings.set(lm.id, roadFacingHeading(lm.lat, lm.lon, world.path))
    }
    return headings
  }, [world])

  return (
    <group>
      <ModelSlot path={ASSETS.models.environment}>
        <GlobeGround />
      </ModelSlot>

      <StoryPath />

      <Suspense fallback={null}>
        <RoadsideCity />
      </Suspense>

      {world.landmarks.map((landmark) => (
        <LandmarkBuilding
          key={landmark.id}
          lat={landmark.lat}
          lon={landmark.lon}
          altitude={landmark.altitude ?? 0}
          heading={landmarkHeadings.get(landmark.id)}
          variant={landmark.variant}
          labelColor={landmark.labelColor}
          scale={landmark.scale ?? 0.8}
          enterable
        />
      ))}

      {CAMPUS_DEFS.map((landmark) => (
        <LandmarkBuilding
          key={landmark.id}
          lat={landmark.lat}
          lon={landmark.lon}
          altitude={landmark.altitude ?? 0}
          heading={landmarkHeadings.get(landmark.id)}
          variant={landmark.variant}
          labelColor={landmark.labelColor}
          scale={landmark.scale ?? 0.9}
          enterable={false}
        />
      ))}

      {FOUNTAIN_SPOTS.map(([lat, lon], i) => (
        <Fountain key={`fountain-${i}`} lat={lat} lon={lon} />
      ))}

      {/* NPC/고양이는 Suspense 밖 — GLB 로딩에 가려지지 않게 */}
      <AmbientLife />

      <Suspense fallback={null}>
        <ExternalModel
          path={ASSETS.models.characters.astronaut}
          lat={19}
          lon={10}
          scale={0.95}
          offsetY={0}
        />
        <ExternalModel
          path={ASSETS.models.characters.astronaut}
          lat={21}
          lon={42}
          scale={0.9}
          offsetY={0}
          rotationY={0.8}
        />
      </Suspense>
    </group>
  )
}
