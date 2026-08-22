/**
 * 런타임 에셋 레지스트리 (Kenney CC0 + Sample Models)
 */
export const ASSETS = {
  models: {
    environment: null,
    player: '/models/characters/astronaut.glb',
    buildings: {
      smallA: '/models/buildings/building-small-a.glb',
      smallB: '/models/buildings/building-small-b.glb',
      smallC: '/models/buildings/building-small-c.glb',
      smallD: '/models/buildings/building-small-d.glb',
      garage: '/models/buildings/building-garage.glb',
    },
    props: {
      grassTrees: '/models/buildings/grass-trees.glb',
      grassTreesTall: '/models/buildings/grass-trees-tall.glb',
      grass: '/models/buildings/grass.glb',
      pavement: '/models/buildings/pavement.glb',
      fountain: '/models/buildings/pavement-fountain.glb',
      roadStraight: '/models/buildings/road-straight.glb',
      roadLights: '/models/buildings/road-straight-lightposts.glb',
      roadCorner: '/models/buildings/road-corner.glb',
      parrot: '/models/props/parrot.glb',
      flamingo: '/models/props/flamingo.glb',
      duck: '/models/props/duck.glb',
      boomBox: '/models/buildings/BoomBox.glb',
    },
    characters: {
      astronaut: '/models/characters/astronaut.glb',
      horse: '/models/characters/horse.glb',
    },
  },
  hdr: '/models/environments/potsdamer.hdr',
  audio: {
    bgm: {
      default: '/audio/bgm/default.mp3',
      rainy: '/audio/bgm/rainy.mp3',
      ending: '/audio/bgm/ending.mp3',
    },
    sfx: {
      placeA: '/audio/sfx/placement-a.ogg',
      placeB: '/audio/sfx/placement-b.ogg',
      toggle: '/audio/sfx/toggle.ogg',
      rotate: '/audio/sfx/rotate.ogg',
      remove: '/audio/sfx/removal-a.ogg',
    },
    voice: {},
  },
}

export function hasAsset(path) {
  return typeof path === 'string' && path.length > 0
}
