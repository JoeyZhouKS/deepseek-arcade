import type Phaser from 'phaser'

const bossAtlases = ['boss-down-city-station-studio', 'boss-down-towers', 'boss-down-arena-finale'] as const

type FallenArt = {
  texture: string
  frame?: readonly [number, number, number, number]
  width: number
  baseline: number
  core: readonly [number, number]
}

const [city, towers, arena] = bossAtlases
export const fallenBossArt: Record<string, FallenArt> = {
  twin: { texture: 'twin-down', width: 101, baseline: .85, core: [.46, .66] },
  'dialog-core': { texture: city, frame: [15, 229, 637, 319], width: 104, baseline: .98, core: [.4, .63] },
  'station-o1': { texture: city, frame: [701, 210, 708, 341], width: 114, baseline: .98, core: [.52, .61] },
  'studio-gemini': { texture: city, frame: [1456, 213, 689, 341], width: 122, baseline: .97, core: [.38, .68] },
  'tower-claude': { texture: towers, frame: [20, 258, 582, 254], width: 111, baseline: .97, core: [.36, .61] },
  'upper-claude': { texture: towers, frame: [641, 266, 752, 258], width: 125, baseline: .96, core: [.28, .62] },
  'showdown-opus': { texture: towers, frame: [1424, 233, 656, 282], width: 117, baseline: .97, core: [.35, .68] },
  'showdown-carbon': { texture: arena, frame: [40, 346, 498, 245], width: 105, baseline: .98, core: [.46, .45] },
  'showdown-sol': { texture: arena, frame: [650, 281, 576, 309], width: 113, baseline: .98, core: [.39, .62] },
  'finale-demon': { texture: 'finale-demon-fallen', width: 155, baseline: .98, core: [.27, .53] },
}

export function registerFallenBossFrames(textures: Phaser.Textures.TextureManager) {
  for (const [name, { texture, frame }] of Object.entries(fallenBossArt)) {
    if (!frame || !textures.exists(texture)) continue
    const atlas = textures.get(texture)
    if (!atlas.has(name)) atlas.add(name, 0, ...frame)
  }
}
