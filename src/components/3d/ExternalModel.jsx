import { Suspense, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { useSurfacePose } from './SurfaceGroup'
import { hasAsset } from '../../config/assets'

/**
 * 외부 GLB 로더 (표면 기립)
 */
function Loaded({ path, scale = 1, offsetY = 0 }) {
  const { scene } = useGLTF(path)
  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    return copy
  }, [scene])

  return <primitive object={cloned} scale={scale} position={[0, offsetY, 0]} />
}

export default function ExternalModel({
  path,
  lat,
  lon,
  altitude = 0,
  scale = 1,
  offsetY = 0,
  rotationY = 0,
  fallback = null,
}) {
  const { position, quaternion } = useSurfacePose(lat, lon, altitude)

  if (!hasAsset(path)) {
    return fallback ? (
      <group position={position} quaternion={quaternion}>
        {fallback}
      </group>
    ) : null
  }

  return (
    <group position={position} quaternion={quaternion}>
      <group rotation={[0, rotationY, 0]}>
        <Suspense fallback={fallback}>
          <Loaded path={path} scale={scale} offsetY={offsetY} />
        </Suspense>
      </group>
    </group>
  )
}

export function preloadModels(paths = []) {
  // useGLTF.preload는 이름 때문에 훅으로 오인될 수 있어 모듈 로드 시점에만 쓴다.
  // 컴포넌트 useEffect 안에서는 호출하지 말 것.
  paths.filter(hasAsset).forEach((p) => {
    try {
      useGLTF.preload(p)
    } catch {
      // ignore
    }
  })
}

// 시작 시 백그라운드 프리로드 (훅 규칙 밖)
preloadModels([
  '/models/buildings/building-small-a.glb',
  '/models/buildings/building-small-b.glb',
  '/models/buildings/building-small-c.glb',
  '/models/buildings/building-small-d.glb',
  '/models/buildings/grass-trees.glb',
  '/models/buildings/grass-trees-tall.glb',
  '/models/buildings/grass.glb',
  '/models/buildings/road-straight-lightposts.glb',
  '/models/buildings/pavement-fountain.glb',
  '/models/characters/astronaut.glb',
  '/models/characters/horse.glb',
  '/models/props/duck.glb',
  '/models/props/flamingo.glb',
  '/models/props/parrot.glb',
])
