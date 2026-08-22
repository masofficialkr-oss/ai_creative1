import { ASSETS } from '../config/assets'

/**
 * GLB 원본 바운딩이 수십~수백 유닛이라 scale 1이면 화면을 가린다.
 * 목표 높이(m) / 원본 높이 ≈ scale
 * horse≈182, duck≈154, flamingo≈89, parrot≈34
 */
export const ANIMAL_SPOTS = [
  {
    kind: 'horse',
    lat: 22,
    lon: 18,
    scale: 0.0075,
    path: ASSETS.models.characters.horse,
  },
  {
    kind: 'duck',
    lat: 20,
    lon: -40,
    scale: 0.0028,
    path: ASSETS.models.props.duck,
  },
  {
    kind: 'flamingo',
    lat: 24,
    lon: 48,
    scale: 0.012,
    path: ASSETS.models.props.flamingo,
  },
  {
    kind: 'parrot',
    lat: 21,
    lon: -65,
    scale: 0.011,
    path: ASSETS.models.props.parrot,
  },
]

export const CAT_SPOTS = [
  { lat: 18, lon: 8, yaw: 0.4 },
  { lat: 20, lon: 32, yaw: -0.6 },
  { lat: 19, lon: -28, yaw: 1.0 },
  { lat: 22, lon: -52, yaw: -1.2 },
]

export const VILLAGERS = [
  { lat: 16, lon: 12, palette: '#7b8fa3', accent: '#f0d5c0', yaw: 0.2 },
  { lat: 17, lon: 38, palette: '#a67c7c', accent: '#e8c4a8', yaw: 1.0 },
  { lat: 18, lon: -35, palette: '#6a8f71', accent: '#f2d2b6', yaw: -0.4 },
  { lat: 16.5, lon: -58, palette: '#8b7bb5', accent: '#f0d5c0', yaw: 2.0 },
]
