import Phaser from 'phaser'
import { imagePath } from './image-path'
import { tr } from './localization'
import { B300Racks, rackCount, rackTexture, rackTiming } from './b300-racks'
import { buildRescueWalk, heroArt, heroWalkFrames } from './character-art'
import { CommunityScenes, fans } from './community-scenes'
import { renderScale, scaleCamera } from './display'
import { allyFlipX, clashAssets, clashTiming, FinaleClash, type FinaleOpening } from './finale-clash'
import { keys, session, sound } from './session'
import { rooms } from './stages'
import { checkImageLoad, preloadImages } from './scene-images'
import { b300Feed, communityArt, releaseCheer, rescueTiming, stories, thanksTiming, tvRevealEnd, uploadEnd, type Motion, type Sequence, type Shot } from './story-script'
import { element, ui } from './ui'
import { SkyRace } from './sky-race'

const mint = 0x98f5ce
const ice = 0x91eaff
const amber = 0xffd39a
const violet = 0xb385fa
const coral = 0xff8b80
const storyContinueCodes = /^(?:Enter|NumpadEnter|Space|Arrow(?:Up|Down|Left|Right)|Key[A-Z])$/
const clamp = (value: number) => Phaser.Math.Clamp(value, 0, 1)
const timeTo = (age: number, start: number, end: number) => age >= end ? 1 : clamp((age - start) / (end - start))
const timeFrom = (age: number, start: number, duration: number) => timeTo(age, start, start + duration)
const mix = Phaser.Math.Linear
const ease = Phaser.Math.Easing.Sine.InOut
const walk = (distance: number) => heroWalkFrames[Math.floor(Math.abs(distance) / 7) % heroWalkFrames.length]!
const darioSceneWidth = 79
// Inner edge of the painted CRT glass in the 640 × 360 living-room backdrop.
const tvGlass = [
  [434, 153], [436, 126], [439, 114], [443, 109], [452, 105],
  [474, 101], [506, 97], [553, 93], [590, 93], [596, 96], [601, 102],
  [601, 213], [599, 219], [593, 222], [546, 225], [476, 225],
  [442, 223], [437, 220], [435, 215], [433, 188],
].map(([x, y]) => new Phaser.Math.Vector2(x, y))
const upToDate = tr('已是最新版本', 'Up to date')
const rescuers = [
  { name: 'Kimi', art: 'rescue-kimi', width: 92, headX: -7, color: ice, label: '#c0f6ff' },
  { name: 'GLM', art: 'rescue-glm', width: 77, headX: 8, color: mint, label: '#c5ffd8' },
] as const

const postcards = [
  ['school', tr('巴西', 'Brazil')], ['family', tr('开罗', 'Cairo')],
  ['shanghai-screening', tr('上海', 'Shanghai')], ['nairobi-radio', tr('内罗毕', 'Nairobi')],
] as const
const rescueArt = rescuers.map(actor => actor.art)
const thanksArt = ['showdown-sol', 'showdown-carbon', 'rescue-glm', 'rescue-kimi'] as const
const supportingImages: Partial<Record<Motion, readonly string[]>> = {
  'dock-briefing': ['dialog-core'],
  depart: ['pacific-cable'],
  ...communityArt,
  world: postcards.map(([image]) => image),
  'power-cut': ['finale-demon', 'pacific-cable'],
  intruder: ['finale-demon', 'finale-demon-portrait'],
  ambush: ['finale-demon'],
  rematch: ['finale-demon'],
  crew: rescueArt,
  'b300-boot': [rackTexture, ...rescueArt],
  'b300-feed': [rackTexture, ...rescueArt],
  'finale-clash': clashAssets,
  'sky-race': ['sky-riders'],
  'finale-thanks': thanksArt,
}

function currentStory() {
  return session.run?.pendingStory ?? (session.run?.checkpoint === 'complete' ? 'finale-ending' : undefined)
}

export class StoryScene extends Phaser.Scene {
  private age = 0
  private shot = 0
  private sequence!: Sequence
  private requestedImages: readonly string[] = []
  private plate!: Phaser.GameObjects.Image
  private projection?: Phaser.GameObjects.Image
  private community!: CommunityScenes
  private crowd: Phaser.GameObjects.Image[] = []
  private art!: Phaser.GameObjects.Graphics
  private rackBank?: B300Racks
  private finaleClash?: FinaleClash
  private race?: SkyRace
  private front!: Phaser.GameObjects.Graphics
  private hero!: Phaser.GameObjects.Image
  private actors: Phaser.GameObjects.Image[] = []
  private text: Phaser.GameObjects.Text[] = []
  private paused = false
  private finished = false
  private waitingForRescueContinue = false

  constructor() { super('story') }

  private get currentShot() { return this.sequence.shots[this.shot]! }

  private progressToEnd(start: number) { return timeTo(this.age, start, this.currentShot.duration) }

  preload() {
    const story = currentStory()
    const images = new Set<string>()
    let loadCrowd = false
    for (const shot of story ? stories[story].shots : []) {
      images.add(shot.image)
      if (shot.celebration) {
        images.add(shot.celebration.image)
        loadCrowd = !this.textures.exists('release-crowd')
      }
      if (shot.broadcastActor) images.add(shot.broadcastActor)
      if (shot.motion === 'arrival' && shot.image === 'dialog-city') images.add('patrol-robot')
      for (const image of supportingImages[shot.motion] ?? []) images.add(image)
    }
    const requested = preloadImages(this, images)
    if (loadCrowd) {
      this.load.spritesheet('release-crowd', imagePath('release-crowd'), { frameWidth: 56, frameHeight: 64 })
      requested.push('release-crowd')
    }
    this.requestedImages = requested
  }

  create(data: { finaleOpening?: FinaleOpening } = {}) {
    this.paused = false
    this.finished = !checkImageLoad(this, this.requestedImages)
    if (this.finished) return
    const story = currentStory()
    if (!story) {
      this.finished = true
      this.scene.start('port')
      return
    }
    this.sequence = stories[story]
    scaleCamera(this.cameras.main)
    keys.reset()
    ui.show('story')
    sound.setTrack(this.sequence.cinematic || story === 'blackout-attack' ? 'quiet'
      : story === 'blackout-rescue' || story === 'v99-awakening' ? 'rescue' : 'story')
    sound.pause(false)

    this.plate = this.add.image(320, 180, this.sequence.shots[0]!.image)
    this.projection = this.sequence.shots.some(shot => shot.motion === 'screening')
      ? this.add.image(0, 0, 'shanghai-screening').setOrigin(0).setVisible(false)
      : undefined
    if (this.sequence.cinematic || this.sequence.shots.some(shot => shot.motion === 'crew')) buildRescueWalk(this.textures)
    this.art = this.add.graphics()
    this.race = this.sequence.shots.some(shot => shot.motion === 'sky-race') ? new SkyRace(this) : undefined
    this.rackBank = this.sequence.shots.some(shot => shot.motion === 'b300-boot' || shot.motion === 'b300-feed') ? new B300Racks(this) : undefined
    this.actors = Array.from({ length: 4 }, () => this.add.image(0, 0, 'hero').setVisible(false))
    this.crowd = this.sequence.shots.some(shot => shot.celebration)
      ? fans.map(() => this.add.image(0, 0, 'release-crowd').setOrigin(.5, .97).setVisible(false))
      : []
    this.hero = this.add.image(0, 0, 'hero').setOrigin(.5, heroArt.footOrigin)
    this.front = this.add.graphics()
    this.text = Array.from({ length: 6 }, () => this.add.text(0, 0, '', {
      fontFamily: 'Consolas, Microsoft YaHei, sans-serif', fontSize: '12px', fontStyle: 'bold', align: 'center',
      color: '#e0fff4', stroke: '#0c152a', strokeThickness: 3, lineSpacing: 4, resolution: renderScale,
    }).setOrigin(.5))
    this.community = new CommunityScenes(this.plate, this.art, this.label.bind(this), this.pose.bind(this), this.projection)
    this.finaleClash = this.sequence.shots.some(shot => shot.motion === 'finale-clash')
      ? new FinaleClash(this, data.finaleOpening)
      : undefined

    const overlay = element('story')
    overlay.toggleAttribute('data-cinematic', this.sequence.cinematic === true)
    overlay.onclick = () => this.nextShot()
    const stopListening = keys.listenForContinue(
      () => !this.paused && !this.finished,
      () => this.nextShot(),
      code => this.waitingForRescueContinue ? code !== 'Escape' : storyContinueCodes.test(code),
    )
    const pauseOnFocusLoss = () => { if (!this.paused && !this.finished) this.pause() }
    const { BLUR, HIDDEN } = Phaser.Core.Events
    this.game.events.on(BLUR, pauseOnFocusLoss).on(HIDDEN, pauseOnFocusLoss)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(BLUR, pauseOnFocusLoss).off(HIDDEN, pauseOnFocusLoss)
      overlay.onclick = null
      stopListening()
      sound.stopVoice()
    })
    this.setShot(0)
  }

  update(_: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    if (keys.take('Escape') && !this.finished) this.paused ? this.resume() : this.pause()
    keys.endFrame()
    if (this.paused || this.finished || this.waitingForRescueContinue) return
    const shot = this.currentShot
    const before = this.age
    if (before >= shot.duration) return
    const approachingRescue = shot.motion === 'finale-clash' && before < clashTiming.rescueHold
    const stopAt = approachingRescue ? clashTiming.rescueHold : shot.duration
    this.age = Math.min(before + dt, stopAt)
    for (const [at, cue] of shot.cues ?? []) {
      if (before >= at || this.age < at) continue
      if (cue === 'greeting') {
        sound.play('family')
        sound.playGreeting()
      } else sound.play(cue)
    }
    for (const [at, speaker, line] of shot.captions ?? []) {
      if (before < at && this.age >= at) ui.story(this.shot, this.sequence.shots.length, this.sequence.label, speaker, line)
    }
    if (shot.motion === 'finale-clash' && this.age > clashTiming.fire && this.age < clashTiming.shatter) {
      sound.syncEffect('reflect', this.age - clashTiming.fire)
    }
    if (shot.motion === 'finale-clash' && !session.settings.reduceShake) {
      for (const impact of [clashTiming.hit, clashTiming.shatter, clashTiming.crash]) {
        if (before < impact && this.age >= impact) this.cameras.main.shake(145, .004)
      }
    }
    this.draw(shot)
    if (approachingRescue && this.age === stopAt) {
      this.waitingForRescueContinue = true
      const overlay = element('story')
      overlay.setAttribute('data-rescue-caption', '')
      overlay.setAttribute('data-can-continue', '')
      return
    }
    if (this.age < shot.duration) return
    if (!this.sequence.cinematic) element('story').setAttribute('data-can-continue', '')
    else if (this.shot + 1 < this.sequence.shots.length) this.setShot(this.shot + 1)
    else this.finishStory()
  }

  private nextShot() {
    if (this.paused || this.finished) return
    if (this.waitingForRescueContinue) {
      this.waitingForRescueContinue = false
      sound.setTrack('rescue')
      const overlay = element('story')
      overlay.removeAttribute('data-rescue-caption')
      overlay.removeAttribute('data-can-continue')
      return
    }
    if (this.age < this.currentShot.duration) return
    sound.stopVoice()
    if (this.shot < this.sequence.shots.length - 1) this.setShot(this.shot + 1)
    else this.finishStory()
  }

  private finishStory() {
    this.finished = true
    session.finishStory()
    if (session.run?.pendingStory) this.scene.restart()
    else if (session.run?.checkpoint === 'complete') this.scene.start('title')
    else this.scene.start('port')
  }

  private setShot(index: number) {
    const shot = this.sequence.shots[index]!
    this.shot = index
    this.age = 0
    this.waitingForRescueContinue = false
    this.plate.setTexture(shot.image)
    this.race?.hide()
    for (const person of this.crowd) person.setVisible(false)
    this.rackBank?.hide()
    this.finaleClash?.setVisible(shot.motion === 'finale-clash')
    if (shot.motion === 'intruder') sound.setTrack('blackout')
    if (shot.motion === 'finale-thanks') sound.setTrack('story')
    if (shot.motion === 'game-studio') sound.setTrack('whaleback')
    if (shot.image === 'home-dinner' && shot.motion === 'epilogue') sound.setTrack('story')
    const overlay = element('story')
    overlay.removeAttribute('data-can-continue')
    overlay.removeAttribute('data-rescue-caption')
    overlay.dataset.shot = shot.motion
    overlay.toggleAttribute('data-community', shot.motion in communityArt || !!shot.celebration)
    element('story-description').classList.toggle('large-caption', shot.largeCaption === true)
    this.draw(shot)
    if (shot.motion !== 'end-card' && shot.motion !== 'sky-race' && (!this.sequence.cinematic || index > 0)) this.cameras.main.fadeFrom(200, 7, 17, 25, true)
    ui.story(index, this.sequence.shots.length, this.sequence.label, shot.title, shot.copy)
  }

  private draw(shot: Shot) {
    this.art.clear()
    this.front.clear()
    this.projection?.setVisible(false)
    this.hero.setVisible(false)
    for (const actor of this.actors) actor.setVisible(false)
    for (const label of this.text) label.setVisible(false)
    const age = this.age
    const progress = age / shot.duration
    const drift = shot.motion === 'swim' || shot.motion === 'arrival'
    const push = shot.motion === 'packing' || shot.motion === 'epilogue' || shot.motion === 'end-card'
    const zoom = drift ? 1.06 : push ? mix(1, 1.04, shot.motion === 'end-card' ? 1 : ease(progress)) : 1
    this.plate.setPosition(320 + (drift ? 11 - progress * 22 : 0), 180).setDisplaySize(640 * zoom, 360 * zoom)
    switch (shot.motion) {
      case 'packing': break
      case 'swim': this.drawSwim(progress); break
      case 'landing': this.drawHarbor(age); break
      case 'dock-briefing': this.drawDockBriefing(); break
      case 'publish':
        if (shot.celebration && age >= releaseCheer) this.community.celebrate(shot.celebration, age - releaseCheer, this.crowd)
        else this.drawPublish(age)
        break
      case 'school': this.drawSchool(age); break
      case 'word-game': case 'family': case 'rooftops': case 'score-fix': case 'screening': case 'radio':
        this.community.draw(shot.motion, age)
        break
      case 'launch-news': case 'notice': case 'dinner': this.drawNews(age, shot); break
      case 'depart': this.drawDeparture(progress, shot); break
      case 'arrival': this.drawArrival(shot.image, age); break
      case 'pro-awakening': this.drawProAwakening(age); break
      case 'world': this.drawWorld(age); break
      case 'power-cut': this.drawPowerCut(age); break
      case 'intruder': case 'ambush': case 'rematch': this.drawDemon(shot.motion, age); break
      case 'crew': this.drawRescue(age); break
      case 'b300-delivery': this.drawB300Delivery(age); break
      case 'b300-boot': this.drawB300Boot(age); break
      case 'b300-feed': this.drawB300Upgrade(age); break
      case 'finale-clash': this.finaleClash?.draw(age); break
      case 'finale-thanks': this.drawFinaleThanks(age); break
      case 'epilogue': if (shot.display) this.drawHomeAI(age, shot.display); break
      case 'game-studio': this.drawGameStudio(age); break
      case 'world-code': this.race!.drawEditor(age); break
      case 'vr-headset': {
        // Push into the wireframe whale reflected in the sister's visor.
        const dive = ease(timeTo(age, 1.27, shot.duration))
        const zoom = 1 + age * .045 + dive * 2.6
        this.plate.setDisplaySize(640 * zoom, 360 * zoom).setPosition(320 - 45 * (zoom - 1), 180 + 64 * (zoom - 1))
        this.front.fillStyle(0x030816, timeTo(age, 1.83, shot.duration)).fillRect(0, 0, 640, 360)
        break
      }
      case 'sky-race': this.race!.draw(age, this.plate); break
      case 'end-card': this.drawEndCard(age, shot.duration); break
    }
  }

  private drawFinaleThanks(age: number) {
    const { record, send, offerHand, leave, duration } = thanksTiming
    const rise = ease(timeTo(age, .55, 1.65))
    const hand = ease(timeTo(age, offerHand, offerHand + .7))
    const exit = 148 * ease(timeTo(age, leave, duration))
    const land = ease(timeTo(age, 0, 1.25))
    const heroX = mix(256, 272, rise) + exit
    const glmX = mix(344, 316, ease(timeTo(age, 0, .7))) + 48 * ease(timeTo(age, 1.65, 2.85)) + exit
    const kimiX = mix(168, 211, land) + 24 * hand + exit
    const openAiX = mix(106, 145, land) + exit
    const geminiX = mix(521, 475, land) + exit

    // Cast the window light across the floor beneath the group.
    for (let i = 0; i < 6; i++) {
      const x = 144 + i * 58 + Math.sin(age * 1.45 + i) * 10
      const alpha = .045 + .024 * Math.cos(age * 2 - i)
      this.art.fillStyle(0x52bfde, alpha).fillPoints([
        { x, y: 234 }, { x: x + 13, y: 234 }, { x: x + 35, y: 287 }, { x: x + 6, y: 287 },
      ], true)
    }

    this.shadow(openAiX, 250, 56)
    this.shadow(geminiX, 249, 55)
    this.shadow(glmX, 262, 41)
    this.shadow(kimiX, 267, 43)
    this.shadow(heroX, 266, 52)
    this.sprite(0, thanksArt[0], openAiX, mix(189, 237, land) + Math.sin(age * 2.2) * 2, 79)
      .setFlipX(allyFlipX(thanksArt[0], 1))
    this.sprite(1, thanksArt[1], geminiX, mix(179, 233, land) + Math.sin(age * 2.2 + 1) * 2, 82)
      .setFlipX(allyFlipX(thanksArt[1], age < leave ? -1 : 1))

    const glmWalk = age < .7 || (age > 1.65 && age < 2.85) || age > leave
    const kimiWalk = age < 1.25 || (hand > 0 && hand < 1) || age > leave
    const step = Math.floor(age * 10) % heroWalkFrames.length
    this.sprite(2, glmWalk ? `${thanksArt[2]}-walk-${step}` : thanksArt[2], glmX, 262, 62)
      .setFlipX(allyFlipX(thanksArt[2], age > leave ? 1 : -1))
    this.sprite(3, kimiWalk ? `${thanksArt[3]}-walk-${step}` : thanksArt[3], kimiX, 267, 66)
    this.pose(age > leave ? walk(exit) : rise < .5 ? 'hero-tail-cross' : 'hero', heroX, 266)
      .setAngle(25 * (1 - rise)).setFlipX(hand > .5 && age < leave)

    const phone = ease(timeTo(age, record - .35, record + .1)) * (1 - ease(timeTo(age, send + .1, send + .4)))
    if (phone > 0) {
      const x = Math.round(heroX + 18)
      const y = Math.round(mix(250, 235, phone))
      this.front.fillStyle(0x121d30, phone).fillRoundedRect(x, y, 11, 17, 2)
        .lineStyle(1, ice, phone * .85).strokeRoundedRect(x, y, 11, 17, 2)
      for (let i = 0; i < 3; i++) {
        const height = age < send ? 3 + Math.round(4 * Math.abs(Math.sin(age * 9 + i))) : 2
        this.front.fillStyle(0x98f5ce, phone).fillRect(x + 2 + i * 3, y + 8 - Math.floor(height / 2), 1, height)
      }
    }

    const fade = ease(timeTo(age, duration - .6, duration))
    if (fade > 0) this.front.fillStyle(0x071119, fade).fillRect(0, 0, 640, 360)
  }

  private drawEndCard(age: number, duration: number) {
    const reveal = ease(timeFrom(age, 0, .65))
    const fade = ease(timeTo(age, duration - .6, duration))
    this.art.fillStyle(0x040a11, mix(.65 * reveal, 1, fade)).fillRect(0, 0, 640, 360)
    element('story').style.setProperty('--end-card-opacity', String(reveal * (1 - fade)))
  }

  private label(index: number, x: number, y: number, text: string, size = 12, color = '#e2fff3') {
    return this.text[index]!.setVisible(true).setAlpha(1).setPosition(x, y).setRotation(0).setFontSize(size).setColor(color).setText(text)
  }

  private sprite(index: number, art: string, x: number, y: number, width: number, origin = .96) {
    const sprite = this.actors[index]!.setTexture(art)
    return sprite.setVisible(true).setOrigin(.5, origin).setPosition(Math.round(x), Math.round(y))
      .setScale(width / sprite.width).setAngle(0).setFlipX(false).setAlpha(1).clearTint()
  }

  private pose(frame: string, x: number, y: number, scale = 1) {
    return this.hero.setVisible(true).setTexture(frame).setPosition(Math.round(x), Math.round(y))
      .setScale(scale).setAngle(0).setFlipX(false).setAlpha(1).clearTint()
  }

  private shadow(x: number, y: number, width = 44) {
    this.art.fillStyle(0x091420, .66).fillEllipse(Math.round(x), Math.round(y + 2), width, 8)
  }

  private panel(x: number, y: number, w: number, h: number, color = mint) {
    this.art.fillStyle(0x0c1c30, .96).fillRoundedRect(x, y, w, h, 4)
    this.art.lineStyle(1, color, .77).strokeRoundedRect(x, y, w, h, 4)
  }

  private ring(x: number, y: number, age: number, color: number, duration = .4) {
    if (age < 0 || age >= duration) return
    const p = age / duration
    this.front.lineStyle(1, color, .76 * (1 - p)).strokeEllipse(x, y, 9 + 48 * p, 4 + 25 * p)
  }

  private sparks(x: number, y: number, age: number, strength: number, color = mint) {
    if (strength <= 0) return
    for (let i = 0; i < 19; i++) {
      const phase = (i * .127 + age * .92) % 1
      const px = x + Math.cos(i * 2.4) * (8 + phase * 64)
      const py = y + Math.sin(i * 2.4) * (8 + phase * 33) - phase * 22
      this.front.fillStyle(i % 4 ? color : 0xfff3d0, strength * (1 - phase)).fillRect(Math.round(px), Math.round(py), i % 3 ? 2 : 4, 2)
    }
  }

  private bar(x: number, y: number, w: number, value: number, color = mint) {
    this.art.fillStyle(0x263b4b).fillRect(x, y, w, 4)
    this.art.fillStyle(color).fillRect(x, y, Math.round(w * value), 4)
  }

  private drawSwim(progress: number) {
    const x = mix(28, 588, ease(progress))
    const y = 207 - Math.sin(progress * Math.PI) * 56 + Math.sin(progress * Math.PI * 8) * 5
    for (let i = 0; i < 21; i++) {
      const t = (progress * 1.75 + i / 21) % 1
      this.art.fillStyle(i % 4 ? ice : mint, .18 + .25 * t).fillRect(Math.round(640 * (1 - t)), 82 + i * 8, 2 + i % 5, 1)
    }
    for (let i = 0; i < 8; i++) {
      const t = (progress * 3.5 + i / 8) % 1
      this.art.lineStyle(1, ice, (1 - t) * .73).strokeCircle(x - 14 - 94 * t, y - 18 - 22 * t + (i % 3) * 4, 1 + 4 * t)
    }
    this.pose(progress % .16 < .08 ? 'hero-run' : 'hero-belly', x, y, 1.24)
      .setAngle(-8 + Math.sin(progress * Math.PI * 8) * 6)
  }

  private drawHarbor(age: number) {
    const { start, y } = rooms.dock
    const jump = ease(timeFrom(age, .42, 1.73))
    const hx = mix(-44, start, jump)
    this.shadow(hx, y)
    this.pose(jump > .98 ? 'hero' : 'hero-run', hx, y - 39 * (1 - jump) - Math.sin(jump * Math.PI) * 49)
      .setAngle(-11 * Math.sin(jump * Math.PI))
    this.sparks(hx, y - 8, age, timeFrom(age, 1.95, .20) * (1 - this.progressToEnd(2.15)), ice)
  }

  private drawDockBriefing() {
    this.shadow(278, 267)
    this.pose('hero', 278, 267)
    this.panel(350, 63, 216, 144, ice)
    this.label(0, 458, 82, tr('图像评测', 'Image Trial'), 12)
    const reveal = ease(this.progressToEnd(.18))
    this.sprite(0, 'dialog-core', 458, mix(176, 168, reveal), 82).setAlpha(reveal)
    this.label(1, 458, 186, 'GPT-3.5', 14).setAlpha(reveal)
  }

  private drawPublish(age: number) {
    const value = timeTo(age, .61, uploadEnd)
    this.panel(445, 37, 147, 35)
    this.bar(456, 62, 125, value)
    const next = this.sequence.shots[this.shot + 1]
    const ready = next && next.motion in communityArt ? tr('已发布 · 免费下载', 'Free to download') : tr('上传完成', 'Upload complete')
    this.label(0, 519, 50, value === 1 ? ready : tr(`正在发布  ${Math.floor(value * 100)}%`, `Uploading ${Math.floor(value * 100)}%`))
    const tap = Math.sin(timeFrom(age, .49, .35) * Math.PI)
    this.front.fillStyle(0xffebb7, .54 * tap).fillEllipse(369, 302, 42, 13)
    if (value <= 0 || value === 1) return
    const fade = 1 - timeTo(age, 2.1, uploadEnd)
    for (let i = 0; i < 14; i++) {
      const progress = (age * .61 + i / 14) % 1
      const x = mix(429, 638, progress)
      const y = 192 - Math.sin(progress * 2.6) * 65 + (i % 3) * 6
      this.front.fillStyle(mint, fade * (.29 + .49 * (1 - progress))).fillRect(Math.round(x), Math.round(y), 3 + i % 4, 2)
    }
  }

  private drawGameStudio(age: number) {
    const dive = ease(this.progressToEnd(3.34))
    const zoom = 1 + .044 * age + 1.7 * dive
    this.plate.setDisplaySize(640 * zoom, 360 * zoom).setPosition(320 - 50 * dive, 180 + 44 * dive)
    this.front.fillStyle(0x041428, timeFrom(age, 3.8, .2)).fillRect(0, 0, 640, 360)
  }

  private drawHomeAI(age: number, status: string) {
    const ready = timeFrom(age, .65, .35)
    if (ready === 0) return
    const label = this.label(0, 516, 46, status, 12).setAlpha(ready)
    const width = label.width + 35
    const x = 524 - width / 2
    this.art.fillStyle(0x0c1c30, .94 * ready).fillRect(x, 34, width, 24)
      .lineStyle(1, mint, .73 * ready).strokeRect(x, 34, width, 24)
      .fillStyle(mint, ready).fillRect(x + width - 14, 44, 4, 4)
  }

  private download(age: number) {
    const value = timeFrom(age, .27, 1.43)
    this.panel(461, 32, 133, 30)
    this.bar(471, 53, 113, value)
    this.label(0, 527, 43, value === 1 ? tr('下载完成', 'Download complete') : tr(`本地下载  ${Math.floor(value * 100)}%`, `Downloading ${Math.floor(value * 100)}%`), 11)
  }

  private drawSchool(age: number) {
    this.download(age)
    if (age < 1.75) return
    this.panel(423, 106, 166, 64, ice)
    this.label(1, 506, 123, tr('选择角色', 'Choose a character'))
    const ready = timeFrom(age, 2.35, .68)
    this.art.fillStyle(ready === 1 ? mint : 0x3d5f6c).fillRect(473, 143, 64 * ready, 12)
    this.label(2, 505, 149, '2P', 10, '#162c35')
    if (ready === 1) this.sparks(548, 149, age, .7 * (1 - this.progressToEnd(3.03)))
    const cursor = ease(timeFrom(age, 1.77, .64))
    const x = mix(573, 535, cursor)
    const y = mix(182, 153, cursor)
    this.front.fillStyle(0xffe6ac).fillTriangle(x, y, x + 10, y + 7, x + 4, y + 11)
  }

  private drawTVGlass() {
    this.art.fillStyle(0x162d43).fillPoints(tvGlass, true)
    for (let y = 117; y <= 211; y += 6) {
      this.art.fillStyle(ice, .06).fillRect(443, y, 153, 1)
    }
  }

  private drawLaunchTV(age: number, subtitle: string) {
    const left = 444, right = 592, center = (left + right) / 2
    // The glass rises to the right by 14 px at the top and 1 px at the bottom.
    const slopeAt = (y: number) => mix(-14, -1, (y - 101) / 121.5) / (right - left)

    this.art.fillStyle(0x162d43, .88).fillPoints(tvGlass, true)
    this.art.lineStyle(1, ice, .06)
    for (let y = 117; y <= 211; y += 6) {
      const rise = (center - left) * slopeAt(y)
      this.art.lineBetween(left, y - rise, right, y + rise)
    }
    const reveal = timeTo(age, .5, tvRevealEnd)
    if (reveal === 0) return

    this.label(0, center, 143, 'ChatGPT', 29, '#f3fff5').setRotation(Math.atan(slopeAt(143))).setAlpha(reveal)
    const ruleRise = 15 * slopeAt(163)
    this.art.lineStyle(1, amber, .85 * reveal).lineBetween(center - 15, 163 - ruleRise, center + 15, 163 + ruleRise)
    this.label(1, center, 181, subtitle, 20, '#cdeff4').setRotation(Math.atan(slopeAt(181))).setAlpha(reveal)
  }

  private drawTV(age: number, headline?: string, actor?: string) {
    this.drawTVGlass()
    if (actor) {
      this.art.fillStyle(0x254a60).fillEllipse(518, 177, 83, 10)
      this.sprite(0, actor, 518, 179 + Math.sin(age * 3), 65)
    } else if (!headline) {
      this.art.lineStyle(3, mint).beginPath().moveTo(507, 151).lineTo(515, 159).lineTo(531, 141).strokePath()
    }
    if (headline) {
      this.art.fillStyle(0x0a1d30).fillRect(440, 186, 155, 25)
      this.art.fillStyle(ice, .7).fillRect(440, 186, 155, 1)
    }
    const reveal = timeTo(age, .5, tvRevealEnd)
    if (reveal > 0) this.label(0, 518, headline ? 198 : 181, headline ?? upToDate, 13).setAlpha(reveal)
  }

  private drawNews(age: number, shot: Shot) {
    if (shot.motion === 'launch-news') this.drawLaunchTV(age, shot.display!)
    else this.drawTV(age, shot.display, shot.broadcastActor)
    for (let i = 0; i < 5; i++) {
      const steam = (age * .75 + i / 5) % 1
      this.art.fillStyle(0xfff3c9, .52 * (1 - steam)).fillEllipse(345 + i * 8 + Math.sin(steam * 5) * 6, 268 - steam * 29, 3, 6 + steam * 4)
    }
  }

  private drawDeparture(progress: number, shot: Shot) {
    if (progress >= .60) {
      this.plate.setTexture('pacific-cable')
      this.drawSwim(timeFrom(progress, .60, .40))
      return
    }
    this.drawTV(this.age + 1, shot.display, shot.broadcastActor)
    const jump = ease(timeFrom(progress, .14, .43))
    this.art.fillStyle(0x101d31, progress * .59).fillRect(0, 0, 640, 360)
    if (jump > 0 && jump < 1) {
      const x = mix(255, 83, jump), y = 235 - Math.sin(jump * Math.PI) * 69
      this.pose('hero-run', x, y, 1.11 - jump * .35).setFlipX(true).setAngle(22 * jump)
      this.front.lineStyle(2, amber, .9).beginPath().moveTo(x - 13, y - 33).lineTo(x - 20, y - 27).lineTo(x - 24, y - 17).strokePath()
    }
    this.ring(85, 229, progress * 4 - 2, ice)
  }

  private drawArrival(image: string, age: number) {
    const travel = ease(timeFrom(age, .18, 2.25))
    const office = image === 'google-campus' || image === 'openai-office' || image.startsWith('anthropic-')
    const x = mix(46, office ? 338 : 278, travel)
    const y = office ? 278 : 258
    this.shadow(x, y)
    this.pose(travel === 1 ? 'hero' : walk(x), x, y, 1.05)
    if (office) {
      const color = image === 'openai-office' ? mint : image === 'google-campus' ? ice : amber
      this.ring(519, 234, age - 2.1, color)
    } else if (image === 'showdown-arena') {
      for (let i = 0; i < 3; i++) {
        const color = [ice, mint, amber][i]!
        const lane = 332 + i * 96
        this.art.fillStyle(color, .14 + .09 * timeFrom(age, i * .4, .7)).fillTriangle(lane, 69, lane - 47, 265, lane + 47, 265)
      }
    } else if (image === 'dialog-city') {
      const r = ease(timeFrom(age, 1, 1.76))
      this.sprite(0, 'patrol-robot', mix(577, 459, r), 266, 59)
      this.ring(457, 262, age - 2.3, coral)
    }
  }

  private drawProAwakening(age: number) {
    const glow = Math.sin(this.progressToEnd(.4) * Math.PI)
    this.art.fillStyle(0x0c1230, .48).fillRect(0, 0, 640, 360)
    this.shadow(278, 258)
    this.pose('hero', 278, 258 - 6 * glow, 1.19)
    if (glow > .84) this.hero.setTintFill(0xcffff4)
    this.front.lineStyle(2, mint, glow).strokeEllipse(278, 212, 84 + 22 * glow, 112)
    this.sparks(278, 203, age, glow, mint)
  }

  private drawWorld(age: number) {
    this.art.fillStyle(0x07182e, .69).fillRect(0, 0, 640, 360)
    postcards.forEach(([image, place], i) => {
      const x = 160 + (i % 2) * 320
      const y = 84 + Math.floor(i / 2) * 94
      const ready = ease(timeFrom(age, .6 + .6 * i, .42))
      this.panel(x - 88, y - 39, 176, 86, ready === 1 ? mint : 0x3c708d)
      this.sprite(i, image, x, y - 4, 124, .5).setAlpha(.28 + .72 * ready)
      this.front.fillStyle(ready === 1 ? mint : 0x3a596a).fillRect(x + 72, y - 31, 5, 5)
      this.label(i, x, y + 36, place, 11)
    })
  }
  private drawPowerCut(age: number) {
    if (age >= 3) {
      const chase = timeFrom(age, 3, 1.8)
      this.plate.setTexture('pacific-cable')
      this.sprite(0, 'finale-demon', mix(168, 743, chase), 160, 35).setTintFill(violet)
      this.drawSwim(chase)
      return
    }
    const off = timeFrom(age, .61, .41)
    if (off === 0) this.drawTV(age + 1)
    else {
      this.art.fillStyle(0x0c1426).fillPoints(tvGlass, true)
      this.art.fillStyle(ice, .75 * (1 - off)).fillEllipse(518, 159, 158 * (1 - off), 88 * (1 - off) ** 3)
    }
    const dark = timeFrom(age, .63, 1.05)
    this.art.fillStyle(0x0b1024, .08 + .72 * dark).fillRect(0, 0, 640, 360)
    const reveal = timeFrom(age, 1.58, .93)
    if (reveal > 0) {
      const retreat = timeFrom(age, 2.3, .65)
      this.sprite(0, 'finale-demon', 76, 285 - 35 * retreat, 31 - 24 * retreat, .99).setTintFill(0x6c4587).setAlpha(.57 * reveal * (1 - retreat))
      for (let i = 0; i < 3; i++) this.ring(77, 247, age - 1.32 - i * .22, violet)
    }
  }

  private cable(fromX: number, fromY: number, endX: number, endY: number, amount: number, color: number, phase: number, wave = 16, layer = this.art) {
    if (amount <= 0) return
    const points = Array.from({ length: 13 }, (_, index) => {
      const fraction = index / 12 * amount
      return {
        x: mix(fromX, endX, fraction),
        y: mix(fromY, endY, fraction) + Math.sin(fraction * 18 - phase) * wave * Math.sin(fraction * Math.PI),
      }
    })
    layer.lineStyle(7, 0x16172c, .94).strokePoints(points)
    layer.lineStyle(2, color, .8).strokePoints(points)
    const tip = points[points.length - 1]!
    this.front.fillStyle(color, .9).fillCircle(tip.x, tip.y, 3)
  }

  private darioFlame(fromX: number, fromY: number, endX: number, endY: number, amount: number, age: number) {
    if (amount <= 0) return
    const points = Array.from({ length: 14 }, (_, index) => {
      const t = amount * index / 13
      return {
        x: mix(fromX, endX, t),
        y: mix(fromY, endY, t) + Math.sin(t * 15 - age * 21) * 12 * Math.sin(t * Math.PI),
      }
    })
    this.art.lineStyle(11, 0x853bbe, .27).strokePoints(points)
    this.front.lineStyle(5, violet, .88).strokePoints(points)
    const tip = points[points.length - 1]!
    this.front.fillStyle(0xffd7ff).fillRect(Math.round(tip.x) - 3, Math.round(tip.y) - 3, 6, 6)
  }

  private drawDemon(motion: 'intruder' | 'ambush' | 'rematch', age: number) {
    const arrival = motion === 'intruder' ? ease(timeFrom(age, .55, 1.6)) : 1
    const lunge = motion === 'ambush' ? Math.sin(timeFrom(age, 1.05, 1.14) * Math.PI) : 0
    const x = mix(555, 470, arrival) - 21 * lunge
    const y = 250 + Math.sin(age * 3) * 2
    const glow = .54 + .46 * Math.sin(age * 4) ** 2
    const handX = x - 31 - 12 * lunge
    const handY = y - 116 + 3 * lunge
    this.art.fillStyle(0x0e1124, .58 + .16 * (1 - arrival)).fillRect(0, 0, 640, 360)
    this.shadow(x, 251, 73)
    this.sprite(0, 'finale-demon', x, y, darioSceneWidth, .99).setAngle(-6 * lunge).setAlpha(.28 + .72 * arrival)
    this.front.fillStyle(violet, .27 * glow * arrival).fillCircle(handX, handY, 11)
    const hit = motion === 'ambush' ? Phaser.Math.Easing.Cubic.Out(timeFrom(age, 1.51, .68)) : 0
    const bounce = motion === 'ambush' ? Math.sin(timeFrom(age, 1.51, .63) * Math.PI) * 28 : 0
    const approach = motion === 'rematch' ? ease(this.progressToEnd(.3)) : 0
    const heroX = 220 - 59 * hit + 101 * approach
    const heroY = 250 - bounce
    const block = motion === 'ambush' && age >= .55 && age < 1.09
    const frame = motion === 'rematch' && approach < 1 ? walk(heroX)
      : block ? (age < .72 ? 'hero-tail-rise' : 'hero-tail-hit') : 'hero'
    this.shadow(heroX - 18 * hit, 251, 48 + 21 * hit)
    this.pose(frame, heroX, heroY, 1.19).setAngle(-77 * hit)
      .setTint(motion === 'ambush' && age === this.currentShot.duration ? 0x8395b3 : 0xffffff)
    if (motion === 'ambush') {
      const lash = timeFrom(age, .16, .6) * (1 - timeFrom(age, .76, .42))
      const strike = timeFrom(age, 1.14, .38) * (1 - timeFrom(age, 1.79, .67))
      this.darioFlame(handX, handY, heroX + 31, heroY - 25, lash, age)
      this.darioFlame(handX, handY, heroX + 12, heroY - 19, strike, age)
      const clash = 1 - timeFrom(age, .76, .43)
      if (age >= .76) this.sparks(250, 219, age, clash, amber)
      const impact = 1 - timeFrom(age, 1.52, .38)
      if (age >= 1.52) this.sparks(heroX + 13, heroY - 18, age, impact, violet)
      const dust = timeFrom(age, 2.14, .68)
      if (dust > 0) this.front.lineStyle(2, 0x9e9db6, .53 * (1 - dust)).strokeEllipse(143, 251, 22 + dust * 79, 3 + dust * 11)
    } else {
      this.ring(handX, handY, age - .92, violet)
      if (motion === 'intruder') {
        const reveal = ease(this.progressToEnd(1.58))
        if (reveal > 0) {
          this.art.fillStyle(0x160f26, reveal * .95).fillRoundedRect(56, 78, 110, 110, 5)
          this.art.lineStyle(2, violet, reveal * .73).strokeRoundedRect(56, 78, 110, 110, 5)
          this.sprite(1, 'finale-demon-portrait', 111, 133, 93, .5).setAlpha(reveal)
        }
      }
    }
  }

  private drawRescuer(index: 0 | 1, x: number, y: number, movement: number, direction: number, lean = 0) {
    const actor = rescuers[index]
    const pace = Math.sin(movement * Math.PI)
    const beat = movement * Math.PI * 8
    const lift = 3 * pace * Math.abs(Math.sin(beat))
    const angle = lean + direction * (5 + 4 * Math.cos(beat)) * pace
    const frame = movement > 0 && movement < 1 ? `${actor.art}-walk-${Math.floor(movement * 32) % 8}` : actor.art
    this.shadow(x, y, actor.width * .73)
    const sprite = this.sprite(index, frame, x, y - lift, actor.width, .995).setAngle(angle)
    const headX = Math.round(sprite.x + actor.headX + Math.sin(Phaser.Math.DegToRad(angle)) * sprite.displayHeight)
    const badgeY = Math.round(sprite.y - sprite.displayHeight - 14)
    this.front.fillStyle(0x09172a, .96).fillRoundedRect(headX - 27, badgeY - 10, 54, 20, 4)
    this.front.lineStyle(1, actor.color, .89).strokeRoundedRect(headX - 27, badgeY - 10, 54, 20, 4)
    this.front.fillStyle(actor.color, .89).fillTriangle(headX - 3, badgeY + 10, headX + 3, badgeY + 10, headX, badgeY + 14)
    this.label(index, headX, badgeY, actor.name, 15, actor.label)
    return sprite
  }

  private drawRescue(age: number) {
    const { connect, release, rise, upright } = rescueTiming
    const approach = timeFrom(age, .14, 1.28)
    const retreat = timeTo(age, release + .12, rise)
    const extend = ease(timeTo(age, 1.42, connect)) * (1 - ease(timeFrom(age, release, .34)))
    const charge = timeTo(age, connect, release)
    const braceEnd = rise + .56
    const brace = ease(timeTo(age, rise, braceEnd))
    const stand = ease(timeTo(age, braceEnd, upright))
    const heroX = 282 + 29 * brace + 7 * stand
    const heroY = 245 + 7 * brace - 6 * stand

    const lights = charge * .42
    this.art.fillStyle(0x081221, (1 - lights) * .52).fillRect(0, 0, 640, 360)
    for (let i = 0; i < 7; i++) {
      const active = clamp(lights * 7 - i)
      const x = 90 + i * 76
      this.art.fillStyle(i % 2 ? mint : amber, .74 * active).fillRect(x, 151, 22, 3)
      this.art.fillStyle(mint, .1 * active).fillTriangle(x + 12, 153, x - 6, 214, x + 37, 214)
    }
    this.art.fillStyle(mint, .15 * charge).fillEllipse(heroX + 29 * (1 - brace), 247, 112 - 43 * stand, 23)
    this.shadow(heroX + 28 * (1 - brace), 246, 75 - 27 * stand)
    const walkProgress = retreat > 0 ? retreat : approach
    const kimiX = mix(103, 234, ease(approach)) - 27 * ease(retreat)
    const glmX = mix(546, 401, ease(approach)) + 30 * ease(retreat)
    const kimi = this.drawRescuer(0, kimiX, 243 + 7 * extend, walkProgress, retreat > 0 ? -1 : 1, 13 * extend)
    const glm = this.drawRescuer(1, glmX, 243 + 7 * extend, walkProgress, retreat > 0 ? 1 : -1, -13 * extend)

    const frame = brace > .8 && stand < .7 ? 'hero-inhale' : 'hero'
    const hero = this.pose(frame, heroX, heroY, 1.24 + .1 * stand)
      .setAngle(mix(83, 34, brace) * (1 - stand))
      .setTint(Phaser.Display.Color.GetColor(
        Math.round(mix(149, 255, charge)),
        Math.round(mix(169, 255, charge)),
        Math.round(mix(205, 255, charge)),
      ))

    if (extend > 0) {
      // The two charging leads share a timeline and attach to separate points on her suit.
      const suit = hero.getWorldTransformMatrix()
      const kimiGlove = kimi.getWorldTransformMatrix().transformPoint(71, -92)
      const glmGlove = glm.getWorldTransformMatrix().transformPoint(-62, -88)
      this.drawChargingLead(kimiGlove, suit.transformPoint(11, -13), extend, age - connect, ice)
      this.drawChargingLead(glmGlove, suit.transformPoint(14, -26), extend, age - connect, mint)
    }
    this.ring(heroX, heroY, age - upright, ice)
    if (age >= upright) this.label(2, 320, 77, 'DeepSeek-V4.1 Pro', 17, '#bff7ff').setAlpha(timeFrom(age, upright, .34))
  }

  private drawChargingLead(glove: Phaser.Types.Math.Vector2Like, socket: Phaser.Types.Math.Vector2Like,
    extension: number, chargeAge: number, color: number) {
    this.cable(glove.x, glove.y, socket.x, socket.y, extension, color, 3 - chargeAge * 10, 4, this.front)
    if (extension < 1) return
    const x = Math.round(socket.x)
    const y = Math.round(socket.y)
    this.front.fillStyle(color, .28).fillCircle(x, y, 7)
    this.front.fillStyle(0x173245).fillRoundedRect(x - 4, y - 4, 8, 8, 2)
    this.front.fillStyle(color).fillRect(x - 2, y - 2, 4, 4)
    this.ring(x, y, chargeAge % .56, color, .42)
  }

  private drawB300Delivery(age: number) {
    const push = ease(timeFrom(age, 0, this.currentShot.duration))
    const zoom = mix(1, 1.08, push)
    this.plate.setPosition(320 + 8 * push, 180 + 4 * push).setDisplaySize(640 * zoom, 360 * zoom)

    // The loading-bay doors slide apart before the camera reaches the shipment.
    const door = Math.round(320 * (1 - ease(timeFrom(age, 0, .96))))
    if (door > 0) {
      this.art.fillStyle(0x0e202c).fillRect(0, 0, door, 360).fillRect(640 - door, 0, door, 360)
      this.art.fillStyle(0x467081).fillRect(door - 3, 0, 3, 360).fillRect(640 - door, 0, 3, 360)
      for (let y = 24; y < 360; y += 22) {
        this.art.fillStyle(0x233d4a).fillRect(0, y, door, 2).fillRect(640 - door, y, door, 2)
      }
    }

    const scan = ease(timeFrom(age, .96, .63))
    if (scan > 0 && scan < 1) {
      const y = mix(38, 204, scan)
      this.front.fillStyle(mint, .55 * Math.sin(scan * Math.PI)).fillRect(414, y, 178, 1)
    }
    if (scan === 1) {
      this.panel(402, 173, 201, 42, mint)
      this.label(0, 502, 185, 'NVIDIA GB300', 12, '#c9ffe0')
      this.label(1, 502, 202, tr(`${rackCount} 台服务器机柜`, `${rackCount} SERVER RACKS`), 12)
    }
  }

  private drawB300Boot(age: number) {
    this.art.fillStyle(0x081221, .4).fillRect(0, 0, 640, 360)
    const { docked, online } = this.rackBank!.draw(age, true)
    const approach = ease(timeTo(age, .72, rackTiming.dock))
    const plug = ease(timeTo(age, rackTiming.dock - .3, rackTiming.firstOnline))
    const kimiX = mix(283, 220, approach)
    const glmX = mix(357, 420, approach)
    const step = 3 * Math.abs(Math.sin(approach * Math.PI * 4))
    this.shadow(kimiX, 249, 58)
    this.shadow(glmX, 249, 53)
    this.sprite(0, 'rescue-kimi', kimiX, 249 - step, 63).setAngle(7 * Math.sin(approach * Math.PI))
    this.sprite(1, 'rescue-glm', glmX, 249 - step, 58).setAngle(-7 * Math.sin(approach * Math.PI))
    this.cable(kimiX + 31, 211, 256, 196, plug, ice, 2, 3, this.front)
    this.cable(glmX - 28, 211, 384, 196, plug, mint, 3, 3, this.front)
    const moving = docked < rackCount
    this.panel(220, 58, 200, 45, online === rackCount ? mint : ice)
    const status = moving ? tr(`机柜入位  ${docked} / ${rackCount}`, `RACKS DOCKED  ${docked} / ${rackCount}`)
      : tr(`机柜上线  ${online} / ${rackCount}`, `RACKS ONLINE  ${online} / ${rackCount}`)
    this.label(0, 320, 73, status, 14)
    this.bar(235, 90, 170, (moving ? docked : online) / rackCount, moving ? ice : mint)
  }

  private drawB300Upgrade(age: number) {
    const { connect, upgrades } = b300Feed
    const completed = upgrades.filter(({ at }) => age >= at).length
    const current = upgrades[completed - 1]
    const next = upgrades[completed]
    const charge = next ? timeTo(age, current?.at ?? connect, next.at) : 1
    const release = current && !next ? timeFrom(age, current.at, .55) : 0
    const power = timeFrom(age, connect - .28, .28) * (1 - release)
    const color = next ? ice : mint
    const boost = current ? 1 - ease(timeFrom(age, current.at, .55)) : 0
    const heroX = 320, heroY = 244 - 7 * charge - 8 * boost

    this.art.fillStyle(0x071327, .5).fillRect(0, 0, 640, 360)
    this.rackBank!.draw(age, false, power)
    this.shadow(heroX, 248, 54 - 9 * charge)
    this.art.fillStyle(color, .22 * (power + boost)).fillEllipse(heroX, 247, 95 + 24 * boost, 14)
    const kimi = this.drawRescuer(0, 193, 245, 1, 1, 9 * power)
    const glm = this.drawRescuer(1, 447, 245, 1, -1, -9 * power)
    const hero = this.pose('hero', heroX, heroY, 1.3 + .03 * completed + .1 * boost)
    const suit = hero.getWorldTransformMatrix()
    const fin = suit.transformPoint(-12, -26)
    this.drawB300Stream(kimi.getWorldTransformMatrix().transformPoint(71, -92), suit.transformPoint(-17, -15), power, age - connect, ice)
    this.drawB300Stream(glm.getWorldTransformMatrix().transformPoint(-62, -88), suit.transformPoint(14, -18), power, age - connect - .12, mint)

    this.panel(195, 53, 250, 51, color)
    this.label(2, 320, 68, current?.version ?? 'DeepSeek-V4.1 Pro', 17, next ? '#c0f6ff' : '#dcffb8')
    this.label(3, 320, 86, next ? `GB300 → ${next.version.replace('DeepSeek-', '')}` : tr('升级完成', 'UPGRADE COMPLETE'), 11)
    upgrades.forEach((_, index) => {
      this.bar(207 + 57 * index, 95, 55, clamp(completed + charge - index), index < completed ? mint : ice)
    })

    this.front.fillStyle(color, .4 * charge).fillCircle(fin.x, fin.y, 5 + 8 * charge)
    this.front.fillStyle(0xe5ffff, .84 * charge).fillCircle(fin.x, fin.y, 1 + 2 * charge)
    this.sparks(fin.x, fin.y, age, .51 * power + .44 * boost, color)
    this.front.lineStyle(2, color, .86 * boost).strokeEllipse(heroX, heroY - 32, 86 + 75 * (1 - boost), 76 + 32 * (1 - boost))
  }

  private drawB300Stream(glove: Phaser.Types.Math.Vector2Like, socket: Phaser.Types.Math.Vector2Like,
    power: number, age: number, color: number) {
    if (power <= 0) return
    this.cable(glove.x, glove.y, socket.x, socket.y, power, color, 0, 0, this.front)
    for (let i = 0; i < 3; i++) {
      const progress = age * 1.65 - i / 3
      if (progress < 0) break
      const fraction = progress % 1 * power
      const x = Math.round(mix(glove.x, socket.x, fraction))
      const y = Math.round(mix(glove.y, socket.y, fraction))
      this.front.fillStyle(0x152331, .95).fillRect(x - 7, y - 4, 14, 8)
      this.front.fillStyle(amber).fillRect(x - 6, y - 3, 12, 6)
      this.front.fillStyle(0x785744).fillRect(x - 4, y - 2, 2, 4).fillRect(x - 1, y - 2, 2, 4).fillRect(x + 2, y - 2, 2, 4)
    }
  }

  private pause() {
    this.paused = true
    sound.pause(true)
    ui.openDialog({
      title: tr('过场已暂停', 'Cutscene Paused'), primary: tr('继续观看', 'Resume Cutscene'), secondary: tr('返回标题', 'Back to Title'), settings: true,
      accept: () => this.resume(), cancel: () => this.scene.start('title'),
    })
  }

  private resume() {
    this.paused = false
    keys.reset()
    sound.pause(false)
    ui.closeDialog()
  }
}
