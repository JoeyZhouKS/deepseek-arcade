import type Phaser from 'phaser'
import { renderScale } from './display'
import { tr } from './localization'

export const cityRooms = {
  city: { objective: tr('清理对话街区', 'Clear the Chat District'), min: 58, max: 451, start: 100, y: 282 },
  'city-relay': { objective: tr('打败 GPT-4o 的前哨', 'Defeat the GPT-4o Outpost'), min: 463, max: 852, start: 486, y: 281 },
  'city-boss': { objective: tr('打败 GPT-4o', 'Defeat GPT-4o'), min: 861, max: 1247, start: 886, y: 281 },
} as const

const streetWidth = cityRooms['city-boss'].max + 129

export function buildCityScenery(scene: Phaser.Scene) {
  scene.add.image(0, 0, 'dialog-city').setOrigin(0).setScrollFactor(.4).setDepth(-10)
  scene.add.image(640, 0, 'dialog-city').setOrigin(0).setFlipX(true).setScrollFactor(.4).setDepth(-10)
  const street = scene.add.graphics().setDepth(-5)
  street.fillStyle(0x161a3c, .76).fillRect(0, 231, streetWidth, 129)
  street.lineStyle(1, 0x74cdc9, .34).lineBetween(0, 233, streetWidth, 233).lineBetween(0, 333, streetWidth, 333)
  for (let x = 36; x < streetWidth; x += 68) {
    street.lineStyle(1, 0x6f76a6, .27).lineBetween(x, 237, x - 35, 334)
    street.fillStyle(0x8addc6, .62).fillRect(x - 12, 340, 11, 2)
    street.fillStyle(0x7a78ab, .61).fillRect(x - 3, 212, 22, 2)
  }
  for (const [x, label] of [[97, tr('对话街区', 'Chat District')], [595, tr('筑墙试验场', 'Barrier Lab')], [1016, tr('生成中枢', 'Generation Core')]] as const) {
    const sign = scene.add.text(x + 9, 210, label, {
      fontFamily: 'Microsoft YaHei, sans-serif', fontSize: '10px', color: '#c9f4df', resolution: renderScale,
    }).setDepth(-4)
    const width = Math.max(80, sign.width + 22)
    street.fillStyle(0x14182d).fillRect(x - 6, 207, width, 18)
    street.lineStyle(1, 0x94f2c6, .78).strokeRect(x - 6, 207, width, 18)
    street.fillStyle(0x94f2c6, .86).fillRect(x, 213, 3, 6)
  }
  return streetWidth
}
