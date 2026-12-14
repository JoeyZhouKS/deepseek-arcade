import type Phaser from 'phaser'
import { imagePath } from './image-path'
import { tr } from './localization'
import { element, ui } from './ui'

export function preloadImages(scene: Phaser.Scene, names: Iterable<string>) {
  const missing = [...new Set(names)].filter(name => !scene.textures.exists(name))
  if (missing.length) ui.show('loading')
  for (const name of missing) scene.load.image(name, imagePath(name))
  return missing
}

export function checkImageLoad(scene: Phaser.Scene, requested: readonly string[]) {
  if (requested.every(name => scene.textures.exists(name))) return true
  element('loading').hidden = true
  ui.openDialog({
    title: tr('场景加载失败', 'Couldn’t Load the Scene'),
    description: tr('部分素材下载失败，可以重新加载当前场景。', 'Some assets did not load. You can retry this scene.'),
    primary: tr('重试加载', 'Retry Loading'),
    secondary: tr('返回标题', 'Back to Title'),
    accept: () => scene.scene.restart(),
    cancel: () => scene.scene.start('title'),
  })
  return false
}
