import type Phaser from 'phaser'
import { tr } from './localization'

export const showdownRoom = { objective: tr('打败三位 Boss', 'Defeat All Three Bosses'), min: 44, max: 596, start: 103, y: 281 }

export function buildShowdownScenery(scene: Phaser.Scene) {
  scene.add.image(0, 0, 'showdown-arena').setOrigin(0).setDepth(-10)
  const g = scene.add.graphics().setDepth(-5)
  g.fillStyle(0x181b31, .63).fillRect(0, 231, 640, 129)
  g.lineStyle(1, 0x777098, .49).lineBetween(0, 253, 640, 253).lineBetween(0, 316, 640, 316)
  for (let x = 20; x < 640; x += 57) {
    g.lineStyle(1, 0x8194a2, .25).lineBetween(x, 235, x - 10, 329)
    g.fillStyle(0xc6a6e2, .51).fillRect(x - 8, 337, 13, 2)
  }
}
