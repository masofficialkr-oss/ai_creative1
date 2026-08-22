import { Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { surfaceMatrix } from '../../config/planet'
import { hasAsset } from '../../config/assets'

const _world = new THREE.Matrix4()

/**
 * GLB 안의 메시 하나를 InstancedMesh로 렌더한다.
 * 인스턴스 수와 무관하게 드로우콜은 1이다.
 */
function InstancedPart({ geometry, material, localMatrix, transforms }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    for (let i = 0; i < transforms.length; i += 1) {
      _world.copy(transforms[i]).multiply(localMatrix)
      mesh.setMatrixAt(i, _world)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [localMatrix, transforms])

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, transforms.length]}
      castShadow={false}
      receiveShadow
    />
  )
}

function Loaded({ path, items, scaleMul, headingOffset, sinkRatio }) {
  const { scene } = useGLTF(path)

  // GLB 내부 메시별 지오메트리/머티리얼과 그 로컬 변환을 뽑는다.
  // 지오메트리와 머티리얼은 공유하므로 clone하지 않는다.
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true)
    const out = []
    scene.traverse((child) => {
      if (child.isMesh && child.geometry) {
        out.push({
          key: child.uuid,
          geometry: child.geometry,
          material: child.material,
          localMatrix: child.matrixWorld.clone(),
        })
      }
    })
    return out
  }, [scene])

  const transforms = useMemo(
    () =>
      items.map((item) => {
        const scale = (item.scale ?? 1) * scaleMul
        return surfaceMatrix(
          new THREE.Matrix4(),
          item.lat,
          item.lon,
          (item.altitude ?? 0) - sinkRatio * scale,
          (item.heading ?? 0) + headingOffset,
          scale,
        )
      }),
    [items, scaleMul, headingOffset, sinkRatio],
  )

  if (parts.length === 0 || transforms.length === 0) return null

  return (
    <group>
      {parts.map((part) => (
        <InstancedPart
          key={part.key}
          geometry={part.geometry}
          material={part.material}
          localMatrix={part.localMatrix}
          transforms={transforms}
        />
      ))}
    </group>
  )
}

/**
 * 같은 GLB를 쓰는 소품 묶음을 인스턴싱으로 배치한다.
 * 인스턴스가 몇 개든 GLB 내부 메시 수만큼만 드로우콜이 든다.
 *
 * @param {string} path GLB 경로
 * @param {Array<{lat:number, lon:number, heading?:number, scale?:number}>} items
 * @param {number} scaleMul 종류별 크기 보정
 * @param {number} headingOffset 에셋 정면이 +Z가 아닐 때 보정하는 각도
 * @param {number} sinkRatio 크기 대비 파묻는 깊이. 격자 타일의 바닥판을 지면 아래로
 *   숨겨 풀밭에 얹힌 패치처럼 보이지 않게 한다
 */
export default function InstancedProps({
  path,
  items,
  scaleMul = 1,
  headingOffset = 0,
  sinkRatio = 0,
}) {
  if (!hasAsset(path) || !items || items.length === 0) return null
  // GLB마다 Suspense를 분리해 한 파일이 전체 World를 막지 않게 한다.
  return (
    <Suspense fallback={null}>
      <Loaded
        path={path}
        items={items}
        scaleMul={scaleMul}
        headingOffset={headingOffset}
        sinkRatio={sinkRatio}
      />
    </Suspense>
  )
}
