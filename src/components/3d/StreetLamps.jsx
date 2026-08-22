import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { surfaceMatrix } from '../../config/planet'

const _world = new THREE.Matrix4()
const _local = new THREE.Matrix4()

function makePart(x, y, z, sx, sy, sz) {
  const m = new THREE.Matrix4().makeScale(sx, sy, sz)
  m.setPosition(x, y, z)
  return m
}

const POLE = makePart(0, 1.55, 0, 0.09, 3.1, 0.09)
const ARM = makePart(0.42, 3.0, 0, 0.7, 0.08, 0.08)
const LAMP = makePart(0.78, 2.88, 0, 0.28, 0.12, 0.2)

/**
 * Kenney 도로+가로등 타일 대신 폴만 인스턴싱.
 * 도로 옆 아스팔트 조각 이탈을 제거한다.
 */
export default function StreetLamps({ items }) {
  const poleRef = useRef(null)
  const armRef = useRef(null)
  const lampRef = useRef(null)

  const poleGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const lampGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])

  const transforms = useMemo(
    () =>
      items.map((item) =>
        surfaceMatrix(
          new THREE.Matrix4(),
          item.lat,
          item.lon,
          item.altitude ?? 0,
          item.heading ?? 0,
          1,
        ),
      ),
    [items],
  )

  useLayoutEffect(() => {
    const apply = (mesh, local) => {
      if (!mesh) return
      for (let i = 0; i < transforms.length; i += 1) {
        _local.copy(local)
        _world.copy(transforms[i]).multiply(_local)
        mesh.setMatrixAt(i, _world)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    apply(poleRef.current, POLE)
    apply(armRef.current, ARM)
    apply(lampRef.current, LAMP)
  }, [transforms])

  if (!items?.length) return null

  return (
    <group>
      <instancedMesh ref={poleRef} args={[poleGeo, undefined, transforms.length]} castShadow={false}>
        <meshStandardMaterial color="#4b5560" flatShading />
      </instancedMesh>
      <instancedMesh ref={armRef} args={[poleGeo, undefined, transforms.length]} castShadow={false}>
        <meshStandardMaterial color="#5c6770" flatShading />
      </instancedMesh>
      <instancedMesh ref={lampRef} args={[lampGeo, undefined, transforms.length]} castShadow={false}>
        <meshStandardMaterial
          color="#fff6d5"
          emissive="#ffe082"
          emissiveIntensity={0.55}
          flatShading
        />
      </instancedMesh>
    </group>
  )
}
