/**
 * GLB의 POSITION 접근자 min/max를 읽어 모델 바운딩 박스를 출력한다.
 * 노드 로컬 변환은 무시하므로 대략적인 크기 파악용이다.
 *
 * 사용: node scripts/measure-glb.mjs
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const TARGETS = [
  'building-small-a',
  'building-small-b',
  'building-small-c',
  'building-small-d',
  'grass-trees',
  'grass-trees-tall',
  'grass',
  'pavement',
  'pavement-fountain',
  'road-straight',
  'road-straight-lightposts',
  'BoomBox',
  'horse',
  'duck',
  'flamingo',
  'parrot',
  'astronaut',
]

const PATH_HINTS = {
  BoomBox: 'public/models/buildings/BoomBox.glb',
  horse: 'public/models/characters/horse.glb',
  duck: 'public/models/props/duck.glb',
  flamingo: 'public/models/props/flamingo.glb',
  parrot: 'public/models/props/parrot.glb',
  astronaut: 'public/models/characters/astronaut.glb',
}

function readGlbJson(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a glb')
  let offset = 12
  while (offset < buf.length) {
    const length = buf.readUInt32LE(offset)
    const type = buf.readUInt32LE(offset + 4)
    const start = offset + 8
    if (type === 0x4e4f534a) return JSON.parse(buf.subarray(start, start + length).toString('utf8'))
    offset = start + length
  }
  throw new Error('no json chunk')
}

function boundsOf(gltf) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const mesh of gltf.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      const idx = prim.attributes?.POSITION
      if (idx === undefined) continue
      const acc = gltf.accessors[idx]
      if (!acc?.min || !acc?.max) continue
      for (let i = 0; i < 3; i += 1) {
        min[i] = Math.min(min[i], acc.min[i])
        max[i] = Math.max(max[i], acc.max[i])
      }
    }
  }
  return { min, max, size: max.map((v, i) => v - min[i]) }
}

const round = (n) => Math.round(n * 1000) / 1000

for (const name of TARGETS) {
  const path = PATH_HINTS[name]
    ? resolve(PATH_HINTS[name])
    : resolve('public/models/buildings', `${name}.glb`)
  if (!existsSync(path)) {
    console.log(`${name.padEnd(26)} MISSING`)
    continue
  }
  try {
    const gltf = readGlbJson(readFileSync(path))
    const { min, max, size } = boundsOf(gltf)
    console.log(
      `${name.padEnd(26)} size=[${size.map(round).join(', ')}]  ` +
        `minY=${round(min[1])} maxY=${round(max[1])}  meshes=${gltf.meshes?.length ?? 0}`,
    )
  } catch (err) {
    console.log(`${name.padEnd(26)} ERROR ${err.message}`)
  }
}
