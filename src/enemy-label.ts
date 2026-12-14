import type Phaser from 'phaser'
import { renderScale } from './display'

export function enemyLabel(scene: Phaser.Scene, name: string) {
  return scene.add.text(0, 0, name, {
    fontFamily: 'Consolas, Microsoft YaHei, monospace', fontSize: '10px', fontStyle: 'bold',
    color: '#effaf4', stroke: '#11192d', strokeThickness: 3, resolution: renderScale,
  }).setOrigin(.5, 1).setDepth(550)
}

export function placeFallenLabel(label: Phaser.GameObjects.Text, sprite: Phaser.GameObjects.Image, others: Phaser.GameObjects.Text[] = []) {
  const camera = sprite.scene.cameras.main
  const margin = label.width / 2 + 4
  const x = Math.max(camera.scrollX + margin, Math.min(sprite.x, camera.scrollX + camera.displayWidth - margin))
  let y = sprite.y - sprite.displayHeight * sprite.originY - 4
  // Moving up past a lower label can put us in the path of a higher one.
  for (const other of others.sort((a, b) => b.y - a.y)) {
    if (Math.abs(x - other.x) < (label.width + other.width) / 2 + 4 &&
        y > other.y - other.height - 3 && y - label.height < other.y + 3) {
      y = other.y - other.height - 3
    }
  }
  label.setPosition(x, Math.round(y))
}
