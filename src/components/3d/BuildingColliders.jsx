import { useMemo } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { surfaceMatrix } from '../../config/planet'

const _m = new THREE.Matrix4()
const _p = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _s = new THREE.Vector3()
const _e = new THREE.Euler()

export default function BuildingColliders({ items }) {
  const boxes = useMemo(() => {
    const list = []
    for (const p of items ?? []) {
      if (p.type !== 'building' || p.band !== 'block') continue
      surfaceMatrix(_m, p.lat, p.lon, 0, p.heading ?? 0, 1)
      _m.decompose(_p, _q, _s)
      _e.setFromQuaternion(_q, 'YXZ')
      const hx = Math.max(0.8, p.scale * 0.38)
      const hy = Math.max(1.2, p.scale * 0.72)
      // 콜라이더 중심을 지면에서 hy 위로 — 바닥과 겹치지 않게
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(_q).multiplyScalar(hy)
      list.push({
        id: p.id,
        position: [_p.x + up.x, _p.y + up.y, _p.z + up.z],
        rotation: [_e.x, _e.y, _e.z],
        args: [hx, hy, hx],
      })
    }
    return list
  }, [items])

  if (boxes.length === 0) return null

  return (
    <RigidBody type="fixed" colliders={false} friction={0.9} restitution={0}>
      {boxes.map((b) => (
        <CuboidCollider
          key={b.id}
          args={b.args}
          position={b.position}
          rotation={b.rotation}
        />
      ))}
    </RigidBody>
  )
}
