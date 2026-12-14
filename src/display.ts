import type Phaser from 'phaser'

export const gameWidth = 640
export const gameHeight = 360
export const renderScale = 1.5

export function scaleCamera(camera: Phaser.Cameras.Scene2D.Camera) {
  camera.setOrigin(0, 0).setZoom(renderScale)
}
