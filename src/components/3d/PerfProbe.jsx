import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { perfStats } from '../../systems/perfStats'

const SAMPLE_SECONDS = 0.4

/**
 * renderer.info를 주기적으로 샘플링해 perfStats에 기록한다.
 * setState를 부르지 않으므로 프레임 비용이 사실상 0이다.
 */
export default function PerfProbe() {
  const gl = useThree((s) => s.gl)
  const acc = useRef({ elapsed: 0, frames: 0 })

  useFrame((_, delta) => {
    const a = acc.current
    a.elapsed += delta
    a.frames += 1
    if (a.elapsed < SAMPLE_SECONDS) return

    perfStats.fps = Math.round(a.frames / a.elapsed)
    perfStats.frameMs = Math.round((a.elapsed / a.frames) * 1000 * 10) / 10
    a.elapsed = 0
    a.frames = 0

    const info = gl.info
    perfStats.calls = info.render.calls
    perfStats.triangles = info.render.triangles
    perfStats.geometries = info.memory.geometries
    perfStats.textures = info.memory.textures
    perfStats.programs = info.programs?.length ?? 0
  })

  return null
}
