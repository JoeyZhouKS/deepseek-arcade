import Phaser from 'phaser'
import { tr } from './localization'
import { buildHeroWalk, heroArt } from './character-art'
import { gameHeight, gameWidth, renderScale } from './display'
import { PortScene } from './port'
import { keys, session, sound } from './session'
import { StoryScene } from './story'
import { element, ui } from './ui'
import './style.css'
import './touch'

class BootScene extends Phaser.Scene {
  constructor() { super('boot') }
  preload() {
    for (const [key, path] of Object.entries(heroArt.textures)) this.load.image(key, path)
  }
  create() {
    buildHeroWalk(this.textures)
    this.scene.start('title')
  }
}

class TitleScene extends Phaser.Scene {
  private confirming = false
  constructor() { super('title') }
  create() {
    this.confirming = false
    session.discardUnfinishedPrologue()
    ui.show('title')
    ui.menu(!!session.run)
    keys.reset()
    sound.setTrack('title')
    sound.pause(false)
    const start = element('start')
    const reset = element('new-run')
    start.onclick = () => this.start(false)
    reset.onclick = () => this.confirmNewGame()
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { start.onclick = null; reset.onclick = null })
  }

  update() {
    if (keys.take('Escape') && this.confirming) ui.cancelDialog()
    if (!this.confirming && keys.take('Enter')) this.start(false)
    keys.endFrame()
  }

  private confirmNewGame() {
    this.confirming = true
    ui.openDialog({
      title: tr('重新开始？', 'Start a new game?'), description: tr('将替换当前进度，从大鱼出发前的序章开始。', 'This replaces your saved progress and starts again from the prologue.'),
      primary: tr('重新开始', 'New Game'), secondary: tr('返回', 'Back'), accept: () => this.start(true),
      cancel: () => { this.confirming = false; ui.closeDialog(); element('new-run').focus() },
    })
  }

  private start(fresh: boolean) {
    if (fresh || !session.run) session.newRun()
    this.enterGame()
  }

  private enterGame() {
    sound.unlock()
    sound.play('click')
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (session.run?.pendingStory || session.run?.checkpoint === 'complete') this.scene.start('story', {})
    else this.scene.start('port', {})
  }
}

export const game = new Phaser.Game({
  type: Phaser.AUTO,
  audio: { noAudio: true },
  parent: 'game',
  width: gameWidth * renderScale,
  height: gameHeight * renderScale,
  antialias: false,
  roundPixels: true,
  autoRound: true,
  backgroundColor: '#101e29',
  scale: { mode: Phaser.Scale.NONE },
  callbacks: { postBoot: ({ canvas }) => Phaser.Display.Canvas.CanvasInterpolation.setBicubic(canvas) },
  scene: [BootScene, TitleScene, PortScene, StoryScene],
})
