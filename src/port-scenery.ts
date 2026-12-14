import type Phaser from 'phaser'
import { renderScale } from './display'
import { rooms } from './stages'

const portWidth = 1662

export function buildPortScenery(scene: Phaser.Scene) {
  const harbor = scene.textures.get('harbor')
  const { width, height } = harbor.get('__BASE')
  const floorTop = 230
  if (!harbor.has('skyline')) {
    harbor.add('skyline', 0, 0, 0, width, floorTop)
    harbor.add('concrete', 0, 0, floorTop, width, height - floorTop)
    // Keep the full backdrop as the default frame for cutscenes.
    harbor.firstFrame = '__BASE'
  }

  scene.add.image(0, 0, 'harbor', 'skyline').setOrigin(0).setScrollFactor(.35).setDepth(-10)
  scene.add.image(width, 0, 'harbor', 'skyline').setOrigin(0).setFlipX(true).setScrollFactor(.35).setDepth(-10)
  for (let x = 0; x < portWidth; x += width) {
    scene.add.image(x, floorTop, 'harbor', 'concrete').setOrigin(0).setFlipX(x % (width * 2) !== 0).setDepth(-6)
  }

  const yard = scene.add.graphics().setDepth(-5)
  yard.fillStyle(0x071626, .44).fillRect(0, 231, portWidth, 119)
  yard.fillStyle(0x436170, .34).fillRect(0, 235, portWidth, 1).fillRect(0, 328, portWidth, 1)
  yard.fillStyle(0x0b1b2b, .7).fillRect(0, 344, portWidth, 16)
  for (let x = 12; x < 1610; x += 53) {
    yard.fillStyle(0x68818b, .29).fillRect(x, 269, 18, 1).fillRect(x + 16, 298, 23, 1)
    yard.fillStyle(0xbb945f, .65).fillRect(x + 2, 335, 7, 2)
  }
  for (const [x, label, color] of [
    [123, 'PACIFIC CABLE', 0x7acdb8],
    [553, 'BERTH 02', 0xe9bc79],
    [962, 'GPT-3.5 TERMINAL', 0x69c0d0],
    [1404, 'FIBER EXIT', 0x7acdb8],
  ] as const) {
    yard.fillStyle(0x102632).fillRect(x - 3, 202, 82, 19)
    yard.lineStyle(1, color, .56).strokeRect(x - 3, 202, 82, 19)
    yard.fillStyle(color, .7).fillRect(x + 1, 209, 3, 3)
    yard.fillStyle(0x102632).fillRect(x, 222, 4, 14).fillRect(x + 70, 222, 4, 14)
    scene.add.text(x + 8, 207, label, {
      fontFamily: 'Consolas, monospace', fontSize: '8px', color: '#b6d6da', resolution: renderScale,
    }).setDepth(-4)
  }
  for (const x of [rooms.dock.max - 2, rooms.yard.max - 2, 1399, 1512]) {
    yard.fillStyle(0x183243).fillRect(x - 8, 190, 16, 45)
    yard.fillStyle(0x4a6471).fillRect(x - 7, 190, 15, 4).fillRect(x - 6, 197, 2, 32)
    yard.fillStyle(0xe8bd70).fillRect(x - 1, 200, 6, 3)
  }
  for (let x = 1190; x <= 1300; x += 41) {
    yard.fillStyle(0x132331).fillRect(x, 157, 31, 74)
    yard.lineStyle(1, 0x385570).strokeRect(x, 157, 31, 74)
    for (let y = 164; y < 221; y += 8) {
      yard.fillStyle(0x263f52).fillRect(x + 4, y, 22, 5)
      yard.fillStyle(x % 2 ? 0x5cdab9 : 0x73bbf4).fillRect(x + 22, y + 1, 2, 2)
    }
  }
  return portWidth
}
