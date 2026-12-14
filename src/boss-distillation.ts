import { enemyLabel, placeFallenLabel } from './enemy-label'
import Phaser from 'phaser'
import { fallenBossArt } from './boss-art'
import { heroArt } from './character-art'
import type { EnemySpec, Fighter, Point } from './combat'

const fallDuration = .4
const intakeDuration = 1.52
const releaseDuration = .39
const clamp = Phaser.Math.Clamp
const mix = Phaser.Math.Linear
const mint = 0x8fffe0
const aqua = 0x49bfff
const white = 0xebfff8
export class BossDistillation {
  private readonly label: Phaser.GameObjects.Text
  private readonly sprite: Phaser.GameObjects.Image
  private readonly fallenArt: NonNullable<(typeof fallenBossArt)[string]>
  private age: number
  private startedAt?: number
  readonly landing: Point

  constructor(scene: Phaser.Scene, readonly spec: EnemySpec, private readonly source: Fighter, restored = false, distilled = false) {
    const art = fallenBossArt[spec.art]
    if (!art) throw new Error(`Missing fallen boss art: ${spec.art}`)
    this.fallenArt = art
    this.label = enemyLabel(scene, spec.name!).setVisible(false)
    this.sprite = scene.add.image(source.x, source.y, spec.art).setScale(spec.size ?? 1)
      .setFlipX(source.face > 0).setDepth(source.y - .5)
    this.landing = { x: source.x - source.face * 15, y: source.y }
    this.age = restored ? fallDuration + .4 : 0
    if (distilled) this.startedAt = this.age - intakeDuration - 1
    if (restored) this.setFallenPose()
  }

  get landed() { return this.age >= fallDuration }
  get elapsed() { return this.startedAt === undefined ? undefined : this.age - this.startedAt }
  get progress() { return clamp((this.elapsed ?? 0) / intakeDuration, 0, 1) }
  get finished() { return (this.elapsed ?? 0) >= intakeDuration }
  get releasing() {
    const elapsed = this.elapsed ?? 0
    return elapsed >= intakeDuration && elapsed - intakeDuration < releaseDuration
  }
  get snapshot() { return { ...this.source, art: this.spec.art, distilled: this.finished } }
  get absorbing() { return this.startedAt !== undefined && !this.finished }
  get breath() {
    const time = this.elapsed ?? 0
    return this.absorbing ? Math.min(1, time / .19) * (.8 + Math.sin(time * 15) * .2) : 0
  }

  start() { this.startedAt = this.age }
  destroy() { this.sprite.destroy(); this.label.destroy() }

  update(dt: number) {
    const wasLanded = this.landed
    this.age += dt
    if (wasLanded || !this.landed) return false
    this.setFallenPose()
    return true
  }

  draw(ground: Phaser.GameObjects.Graphics, front: Phaser.GameObjects.Graphics, player: Fighter, targeted: boolean, showSample: boolean, labels: Phaser.GameObjects.Text[]) {
    if (!this.landed) {
      this.drawFall(ground)
      return
    }
    placeFallenLabel(this.label, this.sprite, labels)
    labels.push(this.label)
    const { x, y, flipX, displayWidth, displayHeight } = this.sprite
    const mirror = flipX ? -1 : 1
    this.sprite.setTint(this.finished ? 0x8b9caf : 0xcadbf0)
    ground.fillStyle(0x070f18, .24).fillEllipse(x, y, displayWidth * .63, 6)
    ground.fillStyle(0x050c15, .53)
      .fillEllipse(x - mirror * displayWidth * .18, y, displayWidth * .27, 4)
      .fillEllipse(x + mirror * displayWidth * .25, y - 1, displayWidth * .24, 4)

    const impact = (this.age - fallDuration) / .33
    if (impact >= 0 && impact < 1) {
      ground.lineStyle(2, 0xd3a981, (1 - impact) * .63)
        .strokeEllipse(x, y, 40 + impact * 93, 8 + impact * 19)
    }

    if (!showSample) return
    const { core: [coreX, coreY], baseline } = this.fallenArt
    const core = { x: x + mirror * displayWidth * (coreX - .5), y: y + displayHeight * (coreY - baseline) }
    const time = this.elapsed
    const mouth = { x: player.x + player.face * heroArt.mouthX, y: player.y - heroArt.mouthHeight }
    if (this.finished && time !== undefined) {
      front.fillStyle(0x162439, .9).fillCircle(core.x, core.y, 2)
      if (this.releasing) {
        const release = (time - intakeDuration) / releaseDuration
        front.lineStyle(3, mint, (1 - release) * .84).strokeCircle(mouth.x, mouth.y, 9 + release * 44)
        front.lineStyle(1, white, (1 - release) * .72).strokeCircle(mouth.x, mouth.y, 5 + release * 25)
      }
      return
    }
    const pulse = .5 + Math.sin(this.age * 8) * .5
    const charge = time === undefined ? .48 + pulse * .32 : 1 - time / intakeDuration
    front.fillStyle(aqua, charge * .17).fillCircle(core.x, core.y, 11 + pulse * 3)
    front.lineStyle(1, mint, charge * .8).strokeCircle(core.x, core.y, 4 + pulse * 3)
    front.fillStyle(white, charge).fillRect(core.x - 2, core.y - 2, 4, 4)
    if (time !== undefined) this.drawIntake(front, core, mouth, time)
    else if (targeted) {
      front.lineStyle(1, mint, .25 + pulse * .2).strokeEllipse(x, y + 2, displayWidth * .65, 8)
    }
  }

  private setFallenPose() {
    const { texture, frame, baseline, width } = this.fallenArt
    this.label.setVisible(true)
    this.sprite.setTexture(texture, frame ? this.spec.art : undefined)
      .setOrigin(.5, baseline)
      .setPosition(Math.round(this.landing.x), Math.round(this.landing.y))
      .setScale(width / this.sprite.width)
      .setAngle(0)
      .setFlipX(this.source.face < 0)
  }

  private drawFall(ground: Phaser.GameObjects.Graphics) {
    const t = this.age / fallDuration
    const tip = Phaser.Math.Easing.Cubic.Out(t)
    const hop = Math.sin(Math.PI * t)
    const x = Math.round(mix(this.source.x, this.landing.x, tip))
    const y = Math.round(this.source.y - mix(this.sprite.displayHeight * .48, 28, tip) - 10 * hop)
    this.sprite.setPosition(x, y).setAngle(-this.source.face * tip * 54)
    ground.fillStyle(0x080f18, .31 - hop * .13).fillEllipse(x, this.landing.y, 43 + tip * 11, 5)
  }

  private drawIntake(front: Phaser.GameObjects.Graphics, core: Point, mouth: Point, time: number) {
    const strength = Math.min(1, time / .16, (intakeDuration - time) / .22)
    const bend = 29 + Math.abs(mouth.x - core.x) * .2
    for (let i = 0; i < 3; i++) {
      const lane = i - 1
      const color = i === 1 ? mint : aqua
      const points = Array.from({ length: 19 }, (_, step) => this.streamPoint(core, mouth, bend, time, step / 18, lane))
      front.lineStyle(i === 1 ? 17 : 7, color, strength * .16).strokePoints(points)
      front.lineStyle(i === 1 ? 6 : 2, color, strength * .41).strokePoints(points)
      front.lineStyle(i === 1 ? 2 : 1, i === 1 ? white : color, strength * .83).strokePoints(points)
    }
    for (let i = 0; i < 27; i++) {
      const t = time * 1.55 - i * .074
      if (t <= 0 || t >= 1) continue
      const lane = i % 3 - 1
      const head = this.streamPoint(core, mouth, bend, time, t, lane)
      const tail = this.streamPoint(core, mouth, bend, time, Math.max(0, t - .105), lane)
      front.lineStyle(2, i % 2 ? mint : aqua, strength * .9).lineBetween(tail.x, tail.y, head.x, head.y)
      const size = i % 4 === 0 ? 4 : 2
      front.fillStyle(white, strength).fillRect(Math.round(head.x - size / 2), Math.round(head.y - size / 2), size, size)
    }
    const ripple = (time * 4.5) % 1
    front.fillStyle(aqua, strength * .19).fillCircle(mouth.x, mouth.y, 11 + ripple * 4)
    front.lineStyle(2, mint, ripple * strength * .88).strokeCircle(mouth.x, mouth.y, 17 - ripple * 13)
    front.fillStyle(white, strength * .8).fillCircle(mouth.x, mouth.y, 2 + ripple * 3)
  }

  private streamPoint(core: Point, mouth: Point, bend: number, time: number, t: number, lane: number): Point {
    const curve = Math.sin(Math.PI * t)
    const twist = Math.sin(t * 8.5 - time * 15 + lane * 2.1) * curve
    return {
      x: mix(core.x, mouth.x, t) + twist * (4 + Math.abs(lane) * 5),
      y: mix(core.y, mouth.y, t) - (bend + lane * 13) * curve + twist * 3,
    }
  }
}
