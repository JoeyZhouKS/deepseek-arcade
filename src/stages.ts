import { cityRooms } from './city'
import { tr } from './localization'
import type { EnemySpec, GpuModel } from './combat'
import { finaleRooms } from './finale'
import { officeRooms } from './offices'
import { showdownRoom } from './showdown'

const portArena = { min: 884, max: 1335, y: 282 }
const portBoss = boss({
  art: 'dialog-core', name: 'GPT-3.5', x: 1174, y: 282, moves: ['fan', 'charge', 'blast'], hp: 210, damage: 20, delay: .52, size: 1.16, tempo: 1.12,
}, 'T4')

export const rooms = {
  dock: { objective: tr('完成 GPT-3.5 对练', 'Complete the GPT-3.5 Trial'), min: 58, max: 522, start: 101, y: 282 },
  yard: { objective: tr('打败闸门守卫', 'Defeat the Gate Guards'), min: 535, max: 873, start: 559, y: 283 },
  boss: { ...portArena, objective: tr('打败 GPT-3.5', 'Defeat GPT-3.5'), start: 931 },
  distill: { ...portArena, objective: tr('提取 GPT-3.5 的样本', 'Extract GPT-3.5’s Sample'), start: 1090 },
  escape: { objective: tr('穿过光缆出口', 'Leave Through the Cable Exit'), min: 884, max: 1532, start: 1203, y: 277 },
  ...cityRooms, ...officeRooms, showdown: showdownRoom, ...finaleRooms,
} as const

export type Room = keyof typeof rooms

// Room entrances still trigger forward progression. Boss fights can use the
// whole cleared stretch, including the dock's sample and escape phases.
const retreatStart: Partial<Record<Room, Room>> = {
  boss: 'dock', distill: 'dock', escape: 'dock',
  'city-relay': 'city', 'city-boss': 'city',
  'google-flash': 'google', 'google-boss': 'google',
  'openai-boss': 'openai',
  'anthropic-eval': 'anthropic', 'anthropic-boss': 'anthropic',
  'anthropic-upper-boss': 'anthropic-upper',
}

export function combatBounds(room: Room) {
  return { min: rooms[retreatStart[room] ?? room].min, max: rooms[room].max }
}

// The dock is a tutorial; the three upper corridors share one health bar.
const gentlerDamageRooms = new Set<Room>(['dock', 'anthropic-upper', 'anthropic-review', 'anthropic-servers'])

export function enemyHitDamage(baseDamage: number, room: Room) {
  return Math.round(baseDamage * (gentlerDamageRooms.has(room) ? 1.35 : 1.55))
}

export const nextRoom: Partial<Record<Room, Room>> = {
  dock: 'yard', yard: 'boss', boss: 'distill',
  city: 'city-relay', 'city-relay': 'city-boss',
  google: 'google-flash', 'google-flash': 'google-boss',
  openai: 'openai-eval', 'openai-eval': 'openai-boss',
  anthropic: 'anthropic-eval', 'anthropic-eval': 'anthropic-boss',
  'anthropic-upper': 'anthropic-review', 'anthropic-review': 'anthropic-servers', 'anthropic-servers': 'anthropic-upper-boss',
}

type GuardSet = 'campus' | 'lab' | 'tower' | 'summit'

function patrol(x: number, y: number, delay: number, model: GpuModel, tempo = 1, set?: GuardSet): EnemySpec {
  return { x, y, art: set ? `${set}-patrol` : 'patrol-robot', moves: set === 'summit' ? ['slash', 'charge'] : ['charge', 'blast'], hp: 34, damage: 16, delay, tempo, drop: { model } }
}

function cargo(x: number, y: number, delay: number, model: GpuModel, tempo = 1, set?: GuardSet): EnemySpec {
  return { x, y, art: set ? `${set}-cargo` : 'cargo-robot', moves: set === 'summit' ? ['fan', 'column', 'triple'] : ['shot', 'triple'], hp: 42, damage: 15, delay, tempo, drop: { model } }
}

function boss(spec: EnemySpec, model?: GpuModel, count = 4): EnemySpec {
  return { ...spec, damage: spec.damage * 1.4, drop: model ? { model, count } : spec.drop }
}

// These three rooms share one health bar until the player reaches Opus 4.7.
function upperCorridor(...guards: EnemySpec[]) {
  return [guards.map(guard => ({ ...guard, damage: guard.damage - 3 }))]
}

export const waves: Partial<Record<Room, readonly (readonly EnemySpec[])[]>> = {
  dock: [
    [{ ...patrol(rooms.dock.max - 32, 279, .90, 'T4'), label: tr('GPT-3.5 陪练机', 'GPT-3.5 Trainer') }],
    [cargo(473, 256, 1.15, 'T4'), patrol(427, 307, .64, 'T4')],
  ],
  yard: [[cargo(722, 253, .89, 'T4'), patrol(784, 306, 1.5, 'T4')]],
  boss: [[portBoss]],
  city: [[patrol(294, 273, .77, 'A100', 1.08), cargo(393, 301, 1.52, 'A100', 1.08)]],
  'city-relay': [[boss({ art: 'dialog-core', name: tr('GPT-4o 前哨', 'GPT-4o Outpost'), x: 739, y: 281, moves: ['column', 'shot', 'blast'], hp: 120, damage: 17, delay: .58, size: .8, tempo: 1.13 }, 'A100', 2)]],
  'city-boss': [[boss({ art: 'dialog-core', name: 'GPT-4o', x: 1119, y: 281, moves: ['column', 'pulse', 'column', 'blast'], hp: 290, damage: 20, delay: .5, tempo: 1.15 }, 'A100')]],
  google: [[patrol(301, 272, .67, 'H100', 1.10, 'campus'), cargo(394, 305, 1.34, 'H100', 1.10, 'campus')]],
  'google-flash': [[boss({ art: 'studio-gemini', name: 'Gemini 2.0 Flash', x: 710, y: 281, moves: ['triple', 'blast', 'split'], hp: 155, damage: 16, delay: .54, size: .85, tempo: 1.16 }, 'H100', 2)]],
  'google-boss': [[boss({ art: 'studio-gemini', name: 'Gemini 2.5 Pro', x: 1180, y: 281, moves: ['prism', 'triple', 'prism', 'split'], hp: 400, damage: 13, delay: .48, tempo: 1.18 }, 'H100')]],
  openai: [[cargo(324, 258, .65, 'H200', 1.12, 'lab'), patrol(374, 308, 1.33, 'H200', 1.12, 'lab')]],
  'openai-eval': [[cargo(679, 257, .7, 'H200', 1.16, 'lab'), cargo(750, 307, 1.38, 'H200', 1.16, 'lab')]],
  'openai-boss': [[boss({ art: 'station-o1', name: 'o1', x: 1190, y: 281, moves: ['pulse', 'pulse', 'gate'], hp: 415, damage: 14, delay: .65, tempo: 1.19 }, 'H200')]],
  anthropic: [[patrol(278, 263, .65, 'B200', 1.15, 'tower'), cargo(378, 310, 1.43, 'B200', 1.15, 'tower')]],
  'anthropic-eval': [[boss({ art: 'tower-claude', name: 'Claude Opus 4.1', x: 779, y: 281, moves: ['charge', 'blast'], hp: 115, damage: 18, delay: .68, size: .88, tempo: 1.17 }, 'B200', 2)]],
  'anthropic-boss': [[boss({ art: 'tower-claude', name: 'Claude Opus 4.5', x: 1274, y: 281, moves: ['charge', 'charge', 'stomp'], hp: 450, damage: 16, delay: .6, tempo: 1.22 }, 'B200')]],
  'anthropic-upper': upperCorridor(patrol(277, 256, .6, 'B300', 1.19, 'summit'), cargo(373, 308, 1.32, 'B300', 1.19, 'summit')),
  'anthropic-review': upperCorridor(cargo(691, 266, .65, 'B300', 1.21, 'summit'), patrol(765, 298, 1.45, 'B300', 1.21, 'summit')),
  'anthropic-servers': upperCorridor(patrol(1050, 265, .60, 'B300', 1.24, 'summit'), cargo(1188, 281, 1.13, 'B300', 1.24, 'summit'), patrol(1220, 306, 1.72, 'B300', 1.24, 'summit')),
  'anthropic-upper-boss': [[boss({
    art: 'upper-claude', name: 'Claude Opus 4.7', x: 1576, y: 281,
    hp: 347, damage: 17, delay: .65, tempo: 1.25,
    moves: [
      { normal: ['leap', 'rake'], enraged: ['leap', 'rake', 'pulse'] },
      { normal: ['pulse', 'leap'], enraged: ['pulse', 'leap', 'rake'] },
    ],
  }, 'B300')]],
  showdown: [[
    boss({ art: 'showdown-carbon', key: 'carbon', name: 'Gemini 4 Carbon', x: 276, y: 254, moves: ['prism', 'blast'], hp: 105, damage: 8, delay: 1, tempo: 1.05 }, 'B300', 2),
    boss({ art: 'showdown-sol', key: 'sol', name: 'GPT-6.2 Sol', x: 410, y: 282, moves: ['column', 'pulse'], hp: 125, damage: 8, delay: .4, tempo: 1.05 }, 'B300', 2),
    boss({ art: 'showdown-opus', key: 'opus', name: 'Claude Opus 5.5', x: 546, y: 310, moves: ['charge', 'stomp'], hp: 145, damage: 9, delay: .4, tempo: 1.08 }, 'B300', 2),
  ]],
  'blackout-arena': [[boss({
    art: 'finale-demon', name: tr('达利奥恶魔', 'Demon Dario'), x: 492, y: 282,
    hp: 420, damage: 21, delay: .65, size: .48, tempo: 1.32,
    moves: [
      { normal: ['cross'], enraged: ['cross', 'hunt'] },
      { normal: ['hunt', 'hunt'], enraged: ['hunt', 'hunt', 'cross'] },
      { normal: ['grid', 'reverseGrid'], enraged: ['grid', 'reverseGrid', 'grid'] },
    ],
  })]],
}
