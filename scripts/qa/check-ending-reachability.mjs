/**
 * 힌트 도달 회귀 검사
 * node scripts/qa/check-ending-reachability.mjs
 */
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { readFileSync } from 'node:fs'

const R = 120
function surf(lat, lon) {
  const la = (lat * Math.PI) / 180
  const lo = (lon * Math.PI) / 180
  return new THREE.Vector3(
    R * Math.cos(la) * Math.sin(lo),
    R * Math.sin(la),
    R * Math.cos(la) * Math.cos(lo),
  )
}

const world = readFileSync('src/data/worldLayout.js', 'utf8')
const hintBlocks = [
  ...world.matchAll(/id: '(hint_[^']+)'[\s\S]*?lat: ([-\d.]+)[\s\S]*?lon: ([-\d.]+)/g),
]
assert.ok(hintBlocks.length >= 4, 'hints present')

const path = [
  [10, 0],
  [10, 24],
  [10, 58],
  [14, 72],
  [12, 100],
  [8, 156],
  [10, -70],
  [10, 0],
]
const samples = []
for (let i = 0; i < path.length - 1; i += 1) {
  const [aLat, aLon] = path[i]
  const [bLat, bLon] = path[i + 1]
  let dLon = bLon - aLon
  if (dLon > 180) dLon -= 360
  if (dLon < -180) dLon += 360
  for (let t = 0; t <= 1; t += 0.04) {
    samples.push(surf(aLat + (bLat - aLat) * t, aLon + dLon * t))
  }
}

const PLAY = 40
for (const m of hintBlocks) {
  const lat = Number(m[2])
  const lon = Number(m[3])
  const p = surf(lat, lon)
  let best = Infinity
  for (const s of samples) best = Math.min(best, p.distanceTo(s))
  assert.ok(best <= PLAY, `${m[1]} pathDist ${best.toFixed(1)} > ${PLAY}`)
  console.log('OK ', m[1], 'dist', best.toFixed(1))
}

console.log('OK  ending reachability')
