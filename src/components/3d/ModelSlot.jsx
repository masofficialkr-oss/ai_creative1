import { Suspense } from 'react'
import { useGLTF } from '@react-three/drei'
import { hasAsset } from '../../config/assets'

/**
 * GLB/GLTF 모델 슬롯
 * - path가 없으면 children(프로토타입 메시)을 렌더
 * - 나중에 ASSETS에 경로만 넣으면 실제 모델로 교체됨
 */
function LoadedModel({ path, ...props }) {
  const gltf = useGLTF(path)
  return <primitive object={gltf.scene.clone()} {...props} />
}

export default function ModelSlot({ path, children, ...props }) {
  if (!hasAsset(path)) {
    return <group {...props}>{children}</group>
  }

  return (
    <Suspense fallback={children ?? null}>
      <LoadedModel path={path} {...props} />
    </Suspense>
  )
}
