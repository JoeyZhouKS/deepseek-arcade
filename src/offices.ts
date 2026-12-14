import type Phaser from 'phaser'
import { renderScale } from './display'
import { tr } from './localization'

export const officeRooms = {
  google: { objective: tr('Google 园区 · 清理接待大厅', 'Google Campus · Clear the Lobby'), min: 58, max: 433, start: 100, y: 281 },
  'google-flash': { objective: tr('原型实验室 · 打败 Gemini 2.0 Flash', 'Prototype Lab · Defeat Gemini 2.0 Flash'), min: 446, max: 902, start: 473, y: 281 },
  'google-boss': { objective: tr('Gemini 机房 · 打败 Gemini 2.5 Pro', 'Gemini Server Room · Defeat Gemini 2.5 Pro'), min: 915, max: 1441, start: 941, y: 281 },
  openai: { objective: tr('OpenAI 办公室 · 清理访客前台', 'OpenAI Office · Clear Reception'), min: 58, max: 432, start: 101, y: 281 },
  'openai-eval': { objective: tr('评测区 · 清理测试机器人', 'Evaluation Area · Clear the Test Bots'), min: 445, max: 895, start: 471, y: 281 },
  'openai-boss': { objective: tr('推理实验室 · 打败 o1', 'Reasoning Lab · Defeat o1'), min: 908, max: 1423, start: 934, y: 281 },
  anthropic: { objective: tr('Anthropic 办公室 · 清理接待区', 'Anthropic Office · Clear Reception'), min: 58, max: 426, start: 101, y: 281 },
  'anthropic-eval': { objective: tr('安全评测室 · 打败 Claude Opus 4.1', 'Safety Lab · Defeat Claude Opus 4.1'), min: 438, max: 965, start: 464, y: 281 },
  'anthropic-boss': { objective: tr('Claude 机房 · 打败 Claude Opus 4.5', 'Claude Server Room · Defeat Claude Opus 4.5'), min: 977, max: 1587, start: 1004, y: 281 },
  'anthropic-upper': { objective: tr('Anthropic 楼上 · 清理开放办公区', 'Anthropic Upper Floor · Clear the Office'), min: 58, max: 437, start: 101, y: 281 },
  'anthropic-review': { objective: tr('评审区 · 清理测试机器人', 'Review Area · Clear the Test Bots'), min: 449, max: 858, start: 476, y: 281 },
  'anthropic-servers': { objective: tr('机房走廊 · 打败守卫', 'Server Corridor · Defeat the Guards'), min: 870, max: 1268, start: 896, y: 281 },
  'anthropic-upper-boss': { objective: tr('顶层机房 · 打败 Claude Opus 4.7', 'Top-Floor Server Room · Defeat Claude Opus 4.7'), min: 1280, max: 1900, start: 1306, y: 281 },
} as const

type OfficeRoom = keyof typeof officeRooms
type WallSpan = readonly [sourceX: number, sourceWidth: number, displayWidth: number]
type Office = {
  art: string
  track: 'google' | 'openai' | 'anthropic' | 'upper'
  seam: number
  floor: number
  trim: number
  accent: number
  sections: readonly (readonly [room: OfficeRoom, sign: string, ...wall: WallSpan[]])[]
}

const offices: readonly Office[] = [
  {
    art: 'google-campus', track: 'google', seam: 221, floor: 0x374358, trim: 0x576580, accent: 0xb5dfa0,
    sections: [
      ['google', tr('接待大厅', 'Reception Lobby'), [0, 391, 440]],
      ['google-flash', tr('原型实验室', 'Prototype Lab'), [391, 249, 290], [199, 150, 178]],
      ['google-boss', tr('Gemini 机房', 'Gemini Server Room'), [550, 90, 126], [393, 162, 220], [539, 101, 152], [391, 95, 133]],
    ],
  },
  {
    art: 'openai-office', track: 'openai', seam: 231, floor: 0x244146, trim: 0x3e6264, accent: 0x88e5ca,
    sections: [
      ['openai', tr('访客前台', 'Visitor Reception'), [0, 373, 439]],
      ['openai-eval', tr('模型评测区', 'Model Evaluation'), [216, 153, 172], [376, 262, 291]],
      ['openai-boss', tr('推理实验室', 'Reasoning Lab'), [376, 262, 324], [376, 219, 313]],
    ],
  },
  {
    art: 'anthropic-office', track: 'anthropic', seam: 231, floor: 0x493442, trim: 0x77555d, accent: 0xffc18d,
    sections: [
      ['anthropic', tr('接待区', 'Reception'), [0, 290, 432]],
      ['anthropic-eval', tr('安全评测室', 'Safety Evaluation Lab'), [287, 353, 539]],
      ['anthropic-boss', tr('Claude 机房', 'Claude Server Room'), [473, 167, 240], [473, 167, 239], [304, 179, 265]],
    ],
  },
  {
    art: 'anthropic-upper', track: 'upper', seam: 230, floor: 0x543e4e, trim: 0x815e60, accent: 0xffbd9a,
    sections: [
      ['anthropic-upper', tr('开放办公区', 'Open Office'), [0, 369, 443]],
      ['anthropic-review', tr('评审区', 'Review Area'), [17, 370, 421]],
      ['anthropic-servers', tr('机房走廊', 'Server Corridor'), [369, 271, 410]],
      ['anthropic-upper-boss', tr('顶层机房', 'Top-Floor Server Room'), [369, 271, 381], [369, 271, 370]],
    ],
  },
]

export function officeLayout(room: string) {
  return offices.find(layout => layout.sections.some(([section]) => section === room))
}

export function buildOfficeScenery(scene: Phaser.Scene, room: string) {
  const office = officeLayout(room)
  if (!office) return

  const texture = scene.textures.get(office.art)
  const details = scene.add.graphics().setDepth(-5)
  const labelY = 78
  let x = 0
  for (const [section, sign, ...wall] of office.sections) {
    for (const [sourceX, sourceWidth, displayWidth] of wall) {
      const frame = `wall-${sourceX}-${sourceWidth}`
      if (!texture.has(frame)) texture.add(frame, 0, sourceX, 0, sourceWidth, office.seam)
      scene.add.image(x, 0, office.art, frame).setOrigin(0).setDisplaySize(displayWidth, 232).setDepth(-10)
      if (x) {
        details.fillStyle(0x151c25, .92).fillRect(x - 4, 0, 8, 232)
        details.fillStyle(office.trim).fillRect(x - 2, 0, 2, 231)
      }
      x += displayWidth
    }
    // Leave the Gemini lettering on the prototype lab backdrop visible.
    const labelX = section === 'google-flash' ? 650 : officeRooms[section].start + 27
    const label = scene.add.text(labelX, labelY, sign, {
      fontFamily: 'Microsoft YaHei, sans-serif', fontSize: '10px', fontStyle: 'bold', color: '#f7f4ea', resolution: renderScale,
    }).setOrigin(0, .5).setDepth(-4)
    details.fillStyle(0x13202a).fillRect(labelX - 10, labelY - 10, label.width + 20, 19)
    details.fillStyle(office.accent).fillRect(labelX - 10, labelY - 10, 3, 19)
  }

  const floor = scene.add.graphics().setDepth(-6)
  floor.fillStyle(office.floor).fillRect(0, 232, x, 128)
  floor.fillStyle(0x101825, .36).fillRect(0, 232, x, 7).fillRect(0, 327, x, 33)
  floor.lineStyle(1, office.trim, .58)
  for (const y of [239, 255, 276, 304, 337]) floor.lineBetween(0, y, x, y)
  for (let tile = 0; tile < x + 90; tile += 93) floor.lineBetween(tile, 235, tile - 24, 360)
  return { width: x, track: office.track }
}

export function drawOfficeGate(g: Phaser.GameObjects.Graphics, x: number, open: boolean) {
  const color = open ? 0x9bf4c0 : 0xff9b7e
  if (!open) {
    g.fillStyle(color, .26).fillRect(x - 4, 239, 8, 86)
    g.lineStyle(1, color, .82).lineBetween(x, 243, x, 324)
  }
  for (const y of [238, 326]) {
    g.fillStyle(0x17222e).fillRect(x - 8, y - 10, 16, 13)
    g.fillStyle(color).fillRect(x - 5, y - 8, 10, 3)
  }
}
