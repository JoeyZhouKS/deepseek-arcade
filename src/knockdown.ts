import Phaser from 'phaser'
import type { Face, Point } from './combat'

const impact = .46

export class Knockdown {
  private age = 0
  readonly x: number
  readonly y: number

  constructor(private start: Point, private direction: Face, bounds: { min: number; max: number }) {
    this.x = Phaser.Math.Clamp(start.x + direction * 27, bounds.min, bounds.max)
    this.y = start.y
  }

  get finished() { return this.age >= .96 }

  update(dt: number) {
    const before = this.age
    this.age += dt
    return before < impact && this.age >= impact
  }

  drawHero(sprite: Phaser.GameObjects.Image, ground: Phaser.GameObjects.Graphics, scale: number) {
    const t = Phaser.Math.Clamp((this.age - .05) / (impact - .05), 0, 1)
    const x = Phaser.Math.Linear(this.start.x, this.x, 1 - (1 - t) ** 2)
    const recoil = Phaser.Math.Clamp((this.age - .05) / .19, 0, 1)
    const brace = Phaser.Math.Clamp((this.age - .24) / .22, 0, 1)
    const lift = 7 * Math.sin(Math.PI * recoil)
    const bounce = 2 * Math.sin(Math.PI * Phaser.Math.Clamp((this.age - impact) / .13, 0, 1))
    if (this.age < .05) {
      sprite.setTintFill(0xffc5b6)
    } else {
      const pose = this.age < .24 ? 'hero-recoil' : this.age < impact ? 'hero-brace' : 'hero-down'
      const tilt = pose === 'hero-recoil' ? recoil * 12 : pose === 'hero-brace' ? brace ** 2 * 21 : 0
      sprite.setTexture(pose).setFlipX(this.direction > 0).clearTint()
        .setOrigin(.5, .96).setScale(scale).setAngle(tilt * this.direction)
        .setPosition(Math.round(x), Math.round(this.y - lift - bounce - tilt * .23))
    }
    ground.fillStyle(0x080e19, .65 - lift * .025).fillEllipse(x, this.y + 2, 38 + 37 * t, 7)
  }

  draw(sprite: Phaser.GameObjects.Image, ground: Phaser.GameObjects.Graphics, scale: number) {
    const t = Phaser.Math.Clamp((this.age - .06) / (impact - .06), 0, 1)
    const tip = t * t * (3 - 2 * t)
    const bounce = Math.sin(Math.PI * Phaser.Math.Clamp((this.age - impact) / .16, 0, 1))
    const lift = 10 * 4 * t * (1 - t) + 4 * bounce
    const x = Phaser.Math.Linear(this.start.x, this.x, 1 - (1 - t) ** 2)
    const height = Phaser.Math.Linear(sprite.height * .48, sprite.width * .49, tip)
    const alpha = Phaser.Math.Clamp((.96 - this.age) / .23, 0, 1)
    sprite.setOrigin(.5, .5)
      .setPosition(Math.round(x), Math.round(this.y - height * scale - lift))
      .setScale(scale)
      .setAngle(this.direction * (90 * tip - 7 * bounce)).setAlpha(alpha)
    if (this.age < .07) sprite.setTintFill(0xffc5b6)
    else sprite.clearTint()
    ground.fillStyle(0x080e19, (.65 - lift * .025) * alpha).fillEllipse(x, this.y + 2, 38 + 15 * tip, 7)
  }
}
