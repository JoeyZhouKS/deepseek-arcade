import type Phaser from 'phaser'
import { tr } from './localization'

export const finaleRooms = {
  'blackout-arena': { objective: tr('击败达利奥恶魔', 'Defeat Demon Dario'), min: 42, max: 596, start: 194, y: 280 },
} as const

export const finaleBackdrop = 'blackout-arcade'

export function buildFinaleScenery(scene: Phaser.Scene) {
  scene.add.image(320, 180, finaleBackdrop).setDisplaySize(640, 360)
  scene.add.rectangle(320, 148, 640, 296, 0x100d25, .45)
  scene.add.rectangle(320, 318, 640, 35, 0x141b32, .66)
}
