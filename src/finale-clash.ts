import { enemyLabel, placeFallenLabel } from './enemy-label'
import Phaser from 'phaser'
import { fallenBossArt } from './boss-art'
import { heroArt, heroWalkFrames } from './character-art'
import { gameHeight, gameWidth, renderScale } from './display'
import { tr } from './localization'

type Point = { x: number; y: number }
export type FinaleOpening = { hero: Point; fallen: Point; fallenFlipped: boolean }

const batAtlas = 'finale-demon-bat'
const rescueArt = 'finale-rescue'
const batFrameWidth = 232
const batFrameHeight = 220
const batFrames = ['spread', 'raised', 'down', 'fallen'] as const
const wingbeat = ['raised', 'spread', 'down', 'down', 'spread'] as const
export const clashAssets = [batAtlas, rescueArt, 'finale-demon-fallen', 'showdown-sol', 'showdown-carbon', 'rescue-glm', 'rescue-kimi'] as const
const beamStart = 8.57
const groundImpact = beamStart + 2.35 * 2
export const clashTiming = {
  rise: .52, spread: 1.85, dive: 2.62, hit: 3.18, land: 4.05,
  rally: 4.12, cover: 5.55, rescueHold: 6.55, charge: 7.6,
  fire: beamStart, shatter: groundImpact - .89,
  crash: groundImpact, duration: groundImpact + 2.28,
} as const

const { rise, spread, dive, hit, land, rally, cover, charge, fire, shatter, crash } = clashTiming
const { Clamp: clamp, Linear: mix } = Phaser.Math
const { Cubic, Sine, Quadratic } = Phaser.Math.Easing
const phase = (time: number, start: number, end: number) => clamp((time - start) / (end - start), 0, 1)
const pink = 0xe06baf
const white = 0xfff5eb
const crashGroundY = 304
const fallenArt = fallenBossArt['finale-demon']!
const defaultOpening: FinaleOpening = { hero: { x: 230, y: 279 }, fallen: { x: 408, y: 282 }, fallenFlipped: true }

const allies = [
  { name: 'OpenAI', art: 'showdown-sol', color: 0x54ecc5, x: 133, y: 278, width: 84, air: 39, from: -70, delay: 0 },
  { name: 'Gemini', art: 'showdown-carbon', color: 0x66c7ff, x: 507, y: 278, width: 84, air: 49, from: 710, delay: .19 },
  { name: 'GLM', art: 'rescue-glm', color: 0xb9ed68, x: 213, y: 319, width: 56, air: 0, from: -53, delay: .41 },
  { name: 'Kimi', art: 'rescue-kimi', color: 0xb3a0ff, x: 427, y: 319, width: 66, air: 0, from: 693, delay: .61 },
] as const

type Ally = typeof allies[number]

export function allyFlipX(art: Ally['art'], face: 1 | -1) {
  const nativeFace = art === 'showdown-sol' || art === 'rescue-glm' ? -1 : 1
  return face !== nativeFace
}

export class FinaleClash {
  private readonly layer: Phaser.GameObjects.Container
  private readonly floor: Phaser.GameObjects.Graphics
  private readonly fallenName: Phaser.GameObjects.Text
  private readonly fallen: Phaser.GameObjects.Image
  private readonly bat: Phaser.GameObjects.Image
  private readonly hero: Phaser.GameObjects.Image
  private readonly crew: { sprite: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text }[]
  private readonly fx: Phaser.GameObjects.Graphics
  private readonly rescue: Phaser.GameObjects.Image
  private readonly curtain: Phaser.GameObjects.Graphics
  private readonly healthBar: Phaser.GameObjects.Graphics
  private readonly healthName: Phaser.GameObjects.Text
  private readonly healthValue: Phaser.GameObjects.Text
  private readonly result: Phaser.GameObjects.Text
  private readonly direction: number
  private readonly brace: Point
  private readonly perchX: number
  private readonly landingX: number

  constructor(scene: Phaser.Scene, private readonly opening = defaultOpening) {
    const { hero, fallen } = opening
    this.direction = hero.x <= fallen.x ? 1 : -1
    this.brace = { x: clamp(this.stageX(hero.x), 142, 462), y: clamp(hero.y, 255, 294) }
    this.perchX = clamp(this.brace.x + 167, 309, 510)
    this.landingX = clamp(this.brace.x - 151, 54, 151)
    this.layer = scene.add.container(0, 0)
    this.floor = scene.add.graphics()
    this.fallen = scene.add.image(fallen.x, fallen.y, fallenArt.texture)
      .setOrigin(.5, fallenArt.baseline).setFlipX(opening.fallenFlipped).setTint(0xcadbf0)
    this.fallenName = enemyLabel(scene, tr('达利奥恶魔', 'Demon Dario'))
    this.fallen.setScale(fallenArt.width / this.fallen.width)
    const texture = scene.textures.get(batAtlas)
    if (!texture.has(batFrames[0])) {
      batFrames.forEach((frame, index) => texture.add(frame, 0, (index % 2) * batFrameWidth,
        Math.floor(index / 2) * batFrameHeight, batFrameWidth, batFrameHeight))
    }
    this.bat = scene.add.image(0, 0, batAtlas, batFrames[0]).setOrigin(.5, 94 / batFrameHeight)
    this.hero = scene.add.image(hero.x, hero.y, 'hero').setOrigin(.5, heroArt.footOrigin)
    this.crew = allies.map(ally => ({
      sprite: scene.add.image(0, 0, ally.art).setOrigin(.5, .96),
      label: scene.add.text(0, 0, ally.name, {
        fontFamily: 'Consolas, monospace', fontSize: '12px', fontStyle: 'bold',
        color: Phaser.Display.Color.IntegerToColor(ally.color).rgba, resolution: renderScale,
      }).setOrigin(.5),
    }))
    this.fx = scene.add.graphics()
    this.rescue = scene.add.image(gameWidth / 2, gameHeight / 2, rescueArt).setVisible(false)
    this.curtain = scene.add.graphics()
    this.healthBar = scene.add.graphics()
    const labelStyle = {
      fontFamily: 'Microsoft YaHei, Consolas, sans-serif', fontStyle: 'bold',
      color: '#fff3d8', stroke: '#191529', strokeThickness: 3, resolution: renderScale,
    }
    this.healthName = scene.add.text(158, 29, tr('达利奥恶魔', 'DEMON DARIO'), { ...labelStyle, fontSize: '13px' }).setOrigin(0, .5)
    this.healthValue = scene.add.text(482, 29, '', { ...labelStyle, fontSize: '13px' }).setOrigin(1, .5)
    this.result = scene.add.text(320, 71, tr('达利奥已被击败', 'DARIO DEFEATED'),
      { ...labelStyle, fontSize: '21px', strokeThickness: 4 }).setOrigin(.5)
    this.layer.add([this.floor, this.fallen, this.bat, this.hero, ...this.crew.map(actor => actor.sprite),
      this.fx, this.fallenName, ...this.crew.map(actor => actor.label), this.healthBar, this.healthName, this.healthValue,
      this.result, this.rescue, this.curtain])
  }

  setVisible(visible: boolean) { this.layer.setVisible(visible) }

  draw(time: number) {
    this.floor.clear().fillStyle(0x100d25, .45).fillRect(0, 0, gameWidth, 296)
      .fillStyle(0x141b32, .66).fillRect(0, 301, gameWidth, 35)
    this.fx.clear()
    this.curtain.clear()
    this.drawHero(time)
    const bat = this.batFlight(time)
    this.drawBat(bat, time)
    this.drawHits(bat, time)
    allies.forEach((ally, index) => this.drawAlly(ally, index, bat, time))
    this.drawHealth(time)
    const win = phase(time, crash + .38, crash + .72)
    this.result.setVisible(win > 0).setAlpha(win).setY(79 - win * 8)
    this.drawRescue(time)
    const fade = 1 - phase(time, 0, .38)
    if (fade > 0) this.curtain.fillStyle(0x070814, fade).fillRect(0, 0, gameWidth, gameHeight)
  }

  private drawHealth(time: number) {
    const alpha = phase(time, charge, charge + .27) * (1 - phase(time, crash + .56, crash + .9))
    this.healthBar.clear().setAlpha(alpha)
    this.healthName.setVisible(alpha > 0).setAlpha(alpha)
    this.healthValue.setVisible(alpha > 0).setAlpha(alpha)
    if (alpha === 0) return

    const remaining = 1 - phase(time, fire + .21, crash)
    const width = 324 * remaining
    this.healthValue.setText(`${Math.ceil(remaining * 100)}%`)
    this.healthBar.fillStyle(0x171326, .96).fillRect(150, 17, 340, 40)
      .lineStyle(1, 0x956278, .86).strokeRect(150, 17, 340, 40)
      .fillStyle(0x4b243b).fillRect(158, 39, 324, 10)
    if (width > 0) {
      this.healthBar.fillStyle(0xe65365).fillRect(158, 39, width, 10)
        .fillStyle(0xffa18a).fillRect(158, 39, width, 2)
    }
  }

  // The swoop works from either side of the player's last position.
  private stageX(x: number) { return this.direction > 0 ? x : gameWidth - x }

  private shadow(x: number, y: number, width: number, alpha = .56) {
    this.floor.fillStyle(0x060915, alpha).fillEllipse(x, y + 1, width, 8)
  }

  private drawHero(time: number) {
    const start = this.opening.hero
    const step = Sine.InOut(phase(time, spread - .48, dive))
    const knock = phase(time, hit, land)
    const skid = Cubic.Out(phase(time, land - .12, land + .43))
    const down = Sine.InOut(phase(time, land - .27, land + .17)) * (1 - Sine.InOut(phase(time, cover + .92, charge)))
    const recovery = Sine.InOut(phase(time, crash + .26, crash + .92))
    const x = this.stageX(mix(mix(this.stageX(start.x), this.brace.x, step),
      this.landingX + 15 * recovery, Cubic.Out(knock)) - 14 * skid + 21 * down)
    const floorY = mix(start.y, this.brace.y, step) + 19 * knock
    const lift = Math.sin(knock * Math.PI) * 54
    const walking = step > 0 && step < 1 && Math.abs(start.x - x) > 1
    const braced = time >= hit && recovery < .62
    const pose = braced ? (knock < .45 ? 'hero-run' : 'hero-tail-cross')
      : walking ? heroWalkFrames[Math.floor(time * 16) % heroWalkFrames.length]! : 'hero'
    this.shadow(x, floorY, 53, .55 - lift / 165)
    this.hero.setTexture(pose).setPosition(Math.round(x), Math.round(floorY - lift))
      .setFlipX(this.direction < 0)
      .setAngle(-this.direction * (49 * Math.sin(knock * Math.PI) + 14 * skid * (1 - recovery) + 55 * down))
    if (time >= hit && knock < .18) this.hero.setTintFill(0xffa7bd)
    else this.hero.clearTint()
  }

  private drawRescue(time: number) {
    const alpha = phase(time, cover, cover + .2) * (1 - phase(time, charge - .23, charge))
    this.rescue.setVisible(alpha > 0)
    if (!this.rescue.visible) return
    const progress = phase(time, cover, charge)
    const push = Sine.Out(progress)
    const zoom = 1.01 + push * .067
    this.rescue.setPosition(gameWidth / 2 - 4 * push, gameHeight / 2 - 7 * push)
      .setDisplaySize(gameWidth * zoom, gameHeight * zoom).setAlpha(alpha)

    // Follow Kimi's palm in the illustration as the camera moves.
    const palmX = this.rescue.x + (505 - gameWidth / 2) * zoom
    const palmY = this.rescue.y + (197 - gameHeight / 2) * zoom
    const guard = Sine.Out(phase(time, cover + .22, cover + .84))
    this.curtain.fillStyle(0x81ddfd, alpha * guard * .15).fillCircle(palmX, palmY, 9 + guard * 11)
    for (let index = 0; index < 2; index++) {
      const ripple = (progress * 2 + index * .45) % 1
      this.curtain.lineStyle(1, 0x9fefff, alpha * guard * (1 - ripple) * .43)
        .strokeEllipse(palmX + ripple * 17, palmY, 10 + ripple * 30, 14 + ripple * 51)
    }
    for (let index = 0; index < 15; index++) {
      const drift = (progress * 1.3 + index / 15) % 1
      const x = 51 + (index * 137) % 550 + drift * 18
      const y = 35 + (index * 47) % 235 - drift * 26
      this.curtain.fillStyle(index % 3 ? 0x7fdbfb : 0xffd5a0, alpha * Math.sin(drift * Math.PI) * .63)
        .fillRect(Math.round(x), Math.round(y), 1 + index % 3, 1 + drift)
    }
  }

  private batFlight(time: number) {
    const source = this.opening.fallen
    const build = Sine.Out(phase(time, rise + .25, spread + .24))
    const swoop = Quadratic.In(phase(time, dive, hit))
    const retreat = Sine.Out(phase(time, hit, 4.78))
    const drop = Quadratic.In(phase(time, shatter, crash))
    const recoil = time >= fire + .2 && time < shatter ? 4 * Math.sin(time * 52) : 0
    const x = this.stageX(mix(mix(mix(this.stageX(source.x), this.perchX, build), this.brace.x + 12, swoop),
      320 + 11 * drop, retreat)) + recoil
    const flightY = mix(mix(mix(source.y - 22, 138, build), this.brace.y - 35, swoop), 151, retreat)
    // The lowest wingtip is about 78 pixels below the pivot at the impact angle.
    const y = mix(flightY, crashGroundY - 78, drop)
      + (1 - swoop + retreat) * (1 - drop) * Math.sin(time * 10) * 4
    const scale = mix(.3, 1.21, build) + .14 * Math.sin(swoop * Math.PI) - .41 * drop
    const roll = this.direction * (-swoop * (1 - retreat) * .44 + drop * .9)
    return { x, y, scale, roll, drop }
  }

  private drawBat(bat: ReturnType<FinaleClash['batFlight']>, time: number) {
    const reveal = phase(time, rise + .22, spread)
    const source = this.opening.fallen
    const landed = time >= crash
    const grounded = landed ? { x: bat.x, y: crashGroundY } : source
    const fallenAlpha = landed ? 1 : 1 - reveal
    this.fallen.setPosition(grounded.x, grounded.y).setVisible(fallenAlpha > 0).setAlpha(fallenAlpha)
    this.fallenName.setVisible(fallenAlpha > 0).setAlpha(fallenAlpha)
    if (fallenAlpha > 0) {
      placeFallenLabel(this.fallenName, this.fallen)
      this.shadow(grounded.x, grounded.y, 95, .5 * fallenAlpha)
    }
    this.bat.setVisible(reveal > 0 && !landed)
    if (!this.bat.visible) return
    const beat = Math.floor((time - rise) * 12 + Math.max(0, time - dive) * 3)
    let frame = wingbeat[beat % wingbeat.length]!
    if (time >= shatter) this.bat.setTint(0xb59bac)
    else {
      const hitFlash = time >= fire + .2 && Math.sin(time * 52) > .82
      if (hitFlash) this.bat.setTint(0xffafa3)
      else this.bat.clearTint()
    }
    if (time >= dive && time < hit) frame = 'spread'
    if (time >= fire && frame === 'raised') frame = 'spread'
    this.shadow(bat.x, mix(mix(source.y, 291, reveal), crashGroundY, bat.drop),
      (time >= shatter ? 63 : 92) * bat.scale, reveal * .36)
    this.bat.setFrame(time >= shatter ? 'fallen' : frame)
      .setPosition(bat.x, bat.y).setScale(bat.scale).setRotation(bat.roll)
      .setAlpha(reveal)
  }

  private drawHits(bat: Point, time: number) {
    const source = this.opening.fallen
    const forming = Math.sin(Math.PI * phase(time, rise, spread + .3))
    if (forming > .002) {
      this.floor.fillStyle(0x1c071e, .43 * forming).fillRect(0, 0, gameWidth, gameHeight)
      this.fx.fillStyle(0xc34a91, .20 * forming).fillEllipse(source.x, source.y - 24, 106 * forming, 114 * forming)
      this.fx.lineStyle(2, pink, forming * .85).strokeEllipse(source.x, source.y, 46 + forming * 110, 7 + forming * 28)
      for (let index = 0; index < 24; index++) {
        const lift = (time * .91 + index / 24) % 1
        const angle = index * 2.4 + time * 6
        const x = mix(source.x, bat.x, lift) + Math.cos(angle) * (19 + 48 * (1 - lift))
        const y = mix(source.y - 7, bat.y - 40, lift) + Math.sin(angle) * 9
        this.fx.fillStyle(index % 3 ? pink : white, forming * (.95 - lift * .55)).fillRect(x, y, 2 + index % 4, 4 + index % 5)
      }
    }
    const sweep = phase(time, hit - .14, hit + .22)
    if (sweep > 0 && sweep < 1) {
      const x = this.stageX(this.brace.x + 82 - sweep * 99)
      const y = this.brace.y - 47
      const claw = [{ x: x + 69 * this.direction, y: y - 44 }, { x: x + 27 * this.direction, y: y - 12 }, { x, y: y + 24 }]
      this.fx.lineStyle(12, pink, (1 - sweep) * .33).strokePoints(claw)
      this.fx.lineStyle(3, 0xffc2db, (1 - sweep) * .87).strokePoints(claw)
    }
    this.burst(this.stageX(this.brace.x), this.brace.y - 38, time - hit, .43, pink, 51, 14)
    this.burst(this.stageX(this.landingX - 5), this.brace.y + 17, time - land + .10, .54, 0xaaa3b4, 23, 11)
    this.burst(bat.x, bat.y, time - shatter, .48, 0xffd59d, 94, 26)
    this.burst(bat.x, crashGroundY, time - crash, .88, pink, 71, 23)
  }

  private drawAlly(ally: Ally, index: number, bat: Point, time: number) {
    const { sprite, label } = this.crew[index]!
    const arrival = phase(time, rally + ally.delay, rally + ally.delay + .78)
    sprite.setVisible(arrival > 0)
    label.setVisible(arrival > .18)
    if (!sprite.visible) return
    const feed = phase(time, charge, fire)
    const chargeGlow = time < fire ? feed : 1 - phase(time, shatter, shatter + .28)
    const firing = phase(time, fire, fire + .13) * (1 - phase(time, shatter, shatter + .23))
    const face = ally.x < 320 ? 1 : -1
    const recoil = firing * (3 + 2 * Math.sin(time * 33))
    const moveToAttack = Sine.InOut(phase(time, cover + .29, charge - .27))
    const coversHero = (ally.name === 'GLM' && this.direction > 0) || (ally.name === 'Kimi' && this.direction < 0)
    const approachX = coversHero ? this.stageX(this.landingX + 69) : ally.x
    const x = mix(ally.from, mix(approachX, ally.x, moveToAttack), Cubic.Out(arrival)) - recoil * face
    const y = ally.y - ally.air - Math.sin(Math.PI * arrival) * (ally.air ? 72 : 4)
      + (ally.air ? Math.sin(time * 6 + index) * 3 : 0)
    const running = arrival < 1 && !ally.air
    sprite.setTexture(running ? `${ally.art}-walk-${Math.floor(time * 19) % heroWalkFrames.length}` : ally.art)
      .setFlipX(allyFlipX(ally.art, face)).setPosition(x, y)
      .setScale(ally.width / sprite.width)
    this.shadow(x, ally.y, 41, .53 - ally.air * .004)
    label.setPosition(x, ally.air ? y - sprite.displayHeight - 8 : ally.y + 12).setAlpha(phase(arrival, .18, .62))
    const labelWidth = label.width + 13
    this.fx.fillStyle(0x101427, .88 * label.alpha).fillRect(x - labelWidth / 2, label.y - 9, labelWidth, 18)
      .fillStyle(ally.color, .8 * label.alpha).fillRect(x - labelWidth / 2, label.y + 8, labelWidth, 1)
    const emitter = { x: x + face * ally.width * .37, y: y - sprite.displayHeight * .44 }
    if (time < fire && chargeGlow > 0) {
      const radius = mix(15, 5, feed) + Math.sin(time * 18 + index) * 2
      this.fx.lineStyle(2, ally.color, chargeGlow * .79).strokeCircle(emitter.x, emitter.y, radius)
      this.fx.fillStyle(white, chargeGlow).fillCircle(emitter.x, emitter.y, 2 + 3 * feed)
    }
    if (firing > 0) this.drawBeam(ally, index, emitter, bat, firing, time)
  }

  private drawBeam(ally: Ally, index: number, from: Point, target: Point, strength: number, time: number) {
    const extension = phase(time, fire, fire + .21)
    const to = { x: mix(from.x, target.x, extension), y: mix(from.y, target.y, extension) }
    const points = Array.from({ length: 15 }, (_, step) => {
      const t = step / 14
      const wave = Math.sin(Math.PI * t) * Math.sin(time * 27 + t * (index + 2) * Math.PI)
      return { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) + wave * (4 + index * 3) }
    })
    this.fx.lineStyle(15, ally.color, strength * .20).strokePoints(points)
      .lineStyle(7, ally.color, strength * .83).strokePoints(points)
      .lineStyle(2, white, strength * .89).strokePoints(points)
      .fillStyle(ally.color, strength * .84).fillCircle(from.x, from.y, 9)
      .fillStyle(white, strength * .93).fillCircle(from.x, from.y, 4)
    for (let step = 0; step < 6; step++) {
      const t = (time * (1.55 + index * .17) + step / 6) % 1
      const x = mix(from.x, to.x, t)
      const y = mix(from.y, to.y, t) + Math.sin(step * 4 + time * 11) * 11
      this.fx.fillStyle(step % 2 ? ally.color : white, strength * .86).fillRect(x - 4, y, 8 + index, 2)
    }
    if (extension === 1) {
      this.fx.lineStyle(2, ally.color, strength * .75)
        .strokeCircle(to.x, to.y, 9 + index * 5 + Math.sin(time * 38 + index) * 4)
      this.fx.fillStyle(white, strength * .30).fillCircle(to.x, to.y, 6 + Math.sin(time * 41) * 2)
    }
  }

  private burst(x: number, y: number, elapsed: number, lifetime: number, color: number, radius: number, count: number) {
    if (elapsed < 0 || elapsed >= lifetime) return
    const progress = elapsed / lifetime
    const spread = Cubic.Out(progress)
    const alpha = 1 - progress
    this.fx.lineStyle(2, color, alpha * .84).strokeEllipse(x, y, 12 + spread * radius * 1.6, 8 + spread * radius * .76)
    for (let index = 0; index < count; index++) {
      const angle = index * 2.39996
      const distance = spread * radius * (.39 + index % 5 * .14)
      const sx = x + Math.cos(angle) * distance
      const sy = y + Math.sin(angle) * distance * .68 + progress * progress * 14
      this.fx.fillStyle(index % 4 ? color : white, alpha).fillRect(Math.round(sx), Math.round(sy), 2 + index % 5, 2 + index % 3)
    }
  }
}
