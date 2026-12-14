import { enemyLabel } from './enemy-label'
import Phaser from 'phaser'
import { arenaFloor, attackLanes, attackZones, danger, drawZones, impactDuration, type ComboMove, type Move, type Zone } from './attack-zones'
import { heroArt } from './character-art'
import { Knockdown } from './knockdown'
import { renderScale } from './display'
import { tr } from './localization'
import { session, sound } from './session'

export { arenaFloor }
export type Face = -1 | 1
export type Point = { x: number; y: number }
export type Fighter = Point & { face: Face }
type Phase = 'enter' | 'approach' | 'warning' | 'charge' | 'pulse' | 'recover' | 'down'
type DropSpec = { model: GpuModel; count?: number }
type Chain = readonly [ComboMove, ...ComboMove[]]
type Attack = Move | { normal: Chain; enraged: Chain }

export type EnemySpec = Point & {
  art: string; hp: number; moves: readonly [Attack, ...Attack[]]; damage: number; delay: number
  name?: string; label?: string; key?: 'carbon' | 'sol' | 'opus'; size?: number; tempo?: number
  drop?: DropSpec
}

type Enemy = {
  fall?: Knockdown
  spec: EnemySpec; x: number; y: number; hp: number; face: Face; phase: Phase
  timer: number; hitFlash: number; moveIndex: number; lane: number; endX: number; spent: boolean
  zones: Zone[]
  combo?: { steps: Chain; index: number; enraged: boolean }
  sprite: Phaser.GameObjects.Image; label?: Phaser.GameObjects.Text
}
type Bullet = Point & { vx: number; vy: number; damage: number }
type Bubble = Fighter & { damage: number }
export type CardLoot = Point & { model: GpuModel }
type CardDrop = CardLoot & {
  from: Point
  arc: number
  tilt: number
  age: number
  pickupAge?: number
  icon: Phaser.GameObjects.Graphics
  view: Phaser.GameObjects.Container
  label: Phaser.GameObjects.Text
}
type Effects = {
  hurt: (damage: number, face: Face) => void
  burst: (x: number, y: number, color: number, count: number, speed: number) => void
  bossDefeated: (spec: EnemySpec, source: Fighter) => void
}

const clamp = Phaser.Math.Clamp
const approach = (value: number, target: number, amount: number) => value + clamp(target - value, -amount, amount)
export const facing = (dx: number): Face => dx < 0 ? -1 : 1
const bulletColor = 0xffb480
const cardColors = { T4: 0x8ee7a2, A100: 0xcbdce5, H100: 0xe9bc77, H200: 0x7ddcfc, B200: 0xd7a8ff, B300: 0xffd87c }
export type GpuModel = keyof typeof cardColors
const dropDuration = .32
const bossDropDuration = .58
const pickupDuration = .9
const entranceSpeed = 174
const leapFlight = .46
const windup: Record<Move, number> = {
  shot: .90, triple: .90, fan: .90, charge: .98, pulse: .98, split: 1.12, blast: 1.12,
  column: 1.22, prism: 1.3, gate: 1.5, stomp: 1.45, leap: 1.68,
  slash: .89, rake: 1.18,
  cross: 1.35, hunt: 1.02, grid: 1.22, reverseGrid: 1.22,
}
const skillNames: Record<ComboMove, string> = {
  leap: tr('跃击', 'Leap'), rake: tr('三重斜斩', 'Triple Slash'), pulse: tr('横扫', 'Sweep'),
  cross: tr('十字封锁', 'Cross Lock'), hunt: tr('追击', 'Pursuit'),
  grid: tr('交替电网', 'Grid'), reverseGrid: tr('电网反转', 'Grid Shift'),
}
const bulletRadius = 9
const chargeRadius = 14
const fanSpeed = 38
const shotSpeed = 250
const bossProjectileBoost = 1.15
const bossWindupScale = .75
const bubbleSpeed = 360

function currentAttack(enemy: Enemy) {
  return enemy.spec.moves[enemy.moveIndex]!
}

function enraged(enemy: Enemy) {
  return enemy.combo?.enraged ?? (typeof currentAttack(enemy) !== 'string' && enemy.hp <= enemy.spec.hp / 2)
}

function currentMove(enemy: Enemy): Move {
  if (enemy.combo) return enemy.combo.steps[enemy.combo.index]!
  const attack = currentAttack(enemy)
  return typeof attack === 'string' ? attack : attack.normal[0]
}

function projectileSpeeds(spec: EnemySpec) {
  const tempo = spec.tempo ?? 1
  // Even the first boss must outshoot the fastest cargo robot (tempo 1.24).
  const boost = spec.name ? Math.max(bossProjectileBoost, 1.28 / tempo) : 1
  return { forward: shotSpeed * tempo * boost, lateral: fanSpeed * boost }
}

function airborne(enemy: Enemy) {
  return enemy.phase === 'warning' && currentMove(enemy) === 'leap' && enemy.timer <= leapFlight
}

function dealsContactDamage(enemy: Enemy) {
  // The three rivals only deal damage through telegraphed attacks, even when stacked.
  if (!enemy.hp || enemy.spec.key || enemy.phase === 'enter' || enemy.phase === 'charge') return false
  // Keep escape routes open throughout a combo, even against a wall.
  if (typeof currentAttack(enemy) !== 'string') return false
  // A boss landing on the player or charging into a corner must leave time to get out.
  const move = currentMove(enemy)
  if (move === 'leap') return enemy.phase === 'approach' || (enemy.phase === 'warning' && !airborne(enemy))
  return !(enemy.spec.name && move === 'charge' && enemy.phase === 'recover')
}

function canHit(enemy: Enemy, player: Fighter, reach: number, face = player.face) {
  const dx = (enemy.x - player.x) * face
  return enemy.hp > 0 && !airborne(enemy) && (enemy.phase !== 'enter' || !!enemy.spec.name) && dx >= -16 && dx <= reach
    && Math.abs(enemy.y - player.y) <= (enemy.spec.name ? 25 : 19)
}

export class Combat {
  private enemies: Enemy[] = []
  private activeRival?: Enemy
  private bossesHit = new Set<Enemy>()
  private bullets: Bullet[] = []
  private bubble?: Bubble
  private cards: CardDrop[] = []
  private age = 0

  constructor(private scene: Phaser.Scene, private bounds: { min: number; max: number }, private effects: Effects) {}

  spawn(specs: readonly EnemySpec[], entrance?: 'right') {
    const camera = this.scene.cameras.main
    for (const spec of specs) {
      const sprite = this.scene.add.image(spec.x, spec.y, spec.art).setOrigin(.5, .98).setScale(spec.size ?? 1)
      const x = entrance ? camera.scrollX + camera.displayWidth + sprite.displayWidth / 2 + 4 : spec.x
      sprite.setX(x)
      const displayName = spec.name ?? spec.label
      const label = displayName ? enemyLabel(this.scene, displayName).setPosition(x, spec.y - sprite.displayHeight - 7) : undefined
      const enemy: Enemy = {
        spec, sprite, label, x, y: spec.y, hp: spec.hp, face: -1, phase: entrance ? 'enter' : 'approach', timer: spec.delay,
        hitFlash: 0, moveIndex: 0, lane: spec.y, endX: spec.x, spent: false, zones: [],
      }
      this.enemies.push(enemy)
      if (spec.key) this.activeRival ??= enemy
    }
  }

  enterRoom(bounds: { min: number; max: number }, keepDrops = false) {
    for (const { sprite, label } of this.enemies) { sprite.destroy(); label?.destroy() }
    this.enemies = []
    this.activeRival = undefined
    this.bossesHit.clear()
    this.bullets = []
    this.bubble = undefined
    this.age = 0
    this.bounds = bounds
    this.cards = this.cards.filter(card => {
      if (keepDrops || card.pickupAge !== undefined) return true
      card.view.destroy()
      return false
    })
  }

  get clear() { return this.enemies.every(enemy => enemy.hp === 0) }
  get elapsed() { return this.age }
  get entering() { return this.enemies.some(enemy => enemy.phase === 'enter') }
  get uncollectedCardCount() { return this.cards.filter(card => card.pickupAge === undefined).length }
  get uncollectedCards(): CardLoot[] {
    return this.cards.filter(card => card.pickupAge === undefined).map(({ model, x, y }) => ({ model, x, y }))
  }
  get bosses() {
    return this.enemies.filter(enemy => enemy.spec.name).map(enemy => ({
      name: enemy.spec.name! + (enraged(enemy) ? ' Ⅱ' : ''), key: enemy.spec.key, hp: enemy.hp / enemy.spec.hp * 100,
      active: enemy.phase === 'warning' || enemy.phase === 'charge' || enemy.phase === 'pulse',
    }))
  }

  attackFacing(player: Fighter, reach: number): Face {
    if (this.enemies.some(enemy => canHit(enemy, player, reach))) return player.face
    const reverse = player.face === 1 ? -1 : 1
    return this.enemies.some(enemy => canHit(enemy, player, reach, reverse)) ? reverse : player.face
  }

  swing(player: Fighter, damage: number, reach: number, heavy: boolean, firstFrame: boolean) {
    if (firstFrame) this.bossesHit.clear()
    let hit = false
    for (const enemy of this.enemies) {
      // Bosses can move into the arc mid-swing. Regular enemies keep the initial contact check.
      if (enemy.spec.name ? this.bossesHit.has(enemy) : !firstFrame) continue
      if (!canHit(enemy, player, reach)) continue
      if (enemy.spec.name) this.bossesHit.add(enemy)
      hit = true
      this.hitEnemy(enemy, player.face, damage, heavy)
    }
    return hit
  }

  private hitEnemy(enemy: Enemy, face: Face, damage: number, heavy: boolean) {
    enemy.hp = Math.max(0, enemy.hp - damage)
    enemy.hitFlash = .14
    this.effects.burst(enemy.x, enemy.y - enemy.sprite.displayHeight * .42, heavy ? 0xffd59a : 0xa1f4de, heavy ? 15 : 8, 90)
    if (enemy.hp === 0) {
      enemy.phase = 'down'
      if (enemy === this.activeRival) this.passTurn(enemy)
      enemy.label?.setVisible(false)
      if (enemy.spec.name) {
        enemy.sprite.setVisible(false)
        this.effects.bossDefeated(enemy.spec, { x: enemy.x, y: enemy.y, face: enemy.face })
      } else enemy.fall = new Knockdown(enemy, face, this.bounds)
      const drop = enemy.spec.drop
      if (drop) {
        if (enemy.spec.name) this.dropBossCards(drop, enemy)
        else this.dropCard({ model: drop.model, x: clamp(enemy.x + face * 16, this.bounds.min, this.bounds.max), y: enemy.y }, enemy, 15)
      }
    } else if (enemy.phase === 'approach' || enemy.phase === 'recover') {
      enemy.x = clamp(enemy.x + face * (heavy ? 14 : 5), this.bounds.min, this.bounds.max)
    }
  }

  spitBubble({ x, y, face }: Fighter, damage: number) {
    this.bubble = { x: x + face * heroArt.mouthX, y, face, damage }
    sound.play('spit')
  }

  private updateBubble(dt: number) {
    const bubble = this.bubble
    if (!bubble) return
    const step = bubbleSpeed * dt
    const { x, y, face, damage } = bubble
    const { scrollX: left, displayWidth } = this.scene.cameras.main
    const right = left + displayWidth
    let target: Enemy | undefined
    for (const enemy of this.enemies) {
      if (enemy.x < left || enemy.x > right) continue
      if (!canHit(enemy, bubble, step + 16)) continue
      if (!target || (enemy.x - target.x) * face < 0) target = enemy
    }
    if (target) {
      this.hitEnemy(target, face, damage, false)
      sound.play('pop')
      this.bubble = undefined
      return
    }
    bubble.x += face * step
    if (bubble.x < left - 16 || bubble.x > right + 16) {
      this.effects.burst(bubble.x, y - heroArt.mouthHeight, 0x89edff, 6, 48)
      this.bubble = undefined
    }
  }

  update(dt: number, player: Fighter) {
    const pickedUp = this.updateCards(dt, player)
    this.updateBubble(dt)
    // The last enemy still needs to land after the encounter clears.
    for (const enemy of this.enemies) {
      const fall = enemy.fall
      if (!fall || fall.finished) continue
      if (fall.update(dt)) this.effects.burst(fall.x, fall.y - 3, 0xcbad93, 9, 57)
      if (fall.finished) enemy.sprite.setVisible(false)
    }
    if (this.clear) { this.bullets = []; return pickedUp }
    this.age += dt
    for (const enemy of this.enemies) {
      this.updateEnemy(enemy, dt, player)
      if (!dealsContactDamage(enemy)) continue
      const dx = player.x - enemy.x
      if (Math.abs(dx) <= (enemy.spec.name ? 32 : 26) && Math.abs(player.y - enemy.y) <= 12) {
        this.effects.hurt(enemy.spec.damage, dx ? facing(dx) : enemy.face)
      }
    }
    for (const bullet of this.bullets) {
      const fromX = bullet.x, fromY = bullet.y
      bullet.x += bullet.vx * dt
      bullet.y += bullet.vy * dt
      const progress = clamp((player.x - fromX) / (bullet.x - fromX), 0, 1)
      if (Math.abs(player.x - Phaser.Math.Linear(fromX, bullet.x, progress)) <= 10
        && Math.abs(player.y - Phaser.Math.Linear(fromY, bullet.y, progress)) <= bulletRadius) {
        this.effects.hurt(bullet.damage, facing(bullet.vx))
        bullet.damage = 0
      }
    }
    this.bullets = this.bullets.filter(bullet => bullet.damage && bullet.x > this.bounds.min - 30 && bullet.x < this.bounds.max + 30)
    return pickedUp
  }

  dropBossCards({ model, count = 1 }: DropSpec, origin: Point) {
    const centerX = clamp(origin.x, this.bounds.min + 48, this.bounds.max - 48)
    const centerY = clamp(origin.y, arenaFloor.min + 22, arenaFloor.max - 22)
    const startAngle = Math.random() * Math.PI * 2
    for (let i = 0; i < count; i++) {
      const angle = startAngle + (i + Math.random() * .32) * Math.PI * 2 / count
      const x = clamp(centerX + Math.cos(angle) * (60 + Math.random() * 25), this.bounds.min + 7, this.bounds.max - 7)
      const y = clamp(centerY + Math.sin(angle) * (26 + Math.random() * 10), arenaFloor.min + 4, arenaFloor.max - 4)
      this.dropCard({ model, x, y }, origin, 36 + Math.random() * 22, this.randomCardTilt())
    }
  }

  restoreCards(cards: readonly CardLoot[]) {
    for (const { model, x, y } of cards) {
      if (!Object.hasOwn(cardColors, model)) continue
      const landing = { model, x: clamp(x, this.bounds.min, this.bounds.max), y: clamp(y, arenaFloor.min, arenaFloor.max) }
      this.dropCard(landing, landing, 0, this.randomCardTilt(), bossDropDuration)
    }
  }

  private randomCardTilt() { return facing(Math.random() - .5) * (18 + Math.random() * 17) }

  private dropCard(landing: CardLoot, origin: Point, arc: number, tilt = 0, age = 0) {
    const { model } = landing
    const color = cardColors[model]
    const icon = this.scene.add.graphics()
    icon.fillStyle(0x0b1424).fillRect(-13, -7, 26, 14)
    icon.fillStyle(color).fillRect(-11, -5, 22, 10)
    icon.fillStyle(0x26374a).fillRect(-9, -4, 17, 8)
    icon.fillStyle(0x101b2c).fillRect(-7, -3, 6, 6).fillRect(1, -3, 6, 6)
    icon.fillStyle(color, .8).fillRect(-5, -1, 2, 2).fillRect(3, -1, 2, 2)
    icon.fillStyle(0xf4cc83).fillRect(-7, 5, 12, 2)
    const label = this.scene.add.text(0, -9, `Nvidia ${model}`, {
      fontFamily: 'Consolas, monospace', fontSize: '11px', fontStyle: 'bold',
      color: '#fff9e6', stroke: '#0b1424', strokeThickness: 3, resolution: renderScale,
    }).setOrigin(.5, 1).setVisible(false)
    const view = this.scene.add.container(origin.x, origin.y - 26, [icon, label]).setDepth(552)
    this.cards.push({ ...landing, from: { x: origin.x, y: origin.y }, arc, tilt, age, icon, view, label })
  }

  private updateCards(dt: number, player: Fighter) {
    let pickedUp = false
    for (const card of this.cards) {
      if (card.pickupAge !== undefined) {
        card.pickupAge += dt
        if (card.pickupAge >= pickupDuration) {
          card.view.destroy()
          continue
        }
        const rise = Phaser.Math.Easing.Cubic.Out(Math.min(1, card.pickupAge / .26))
        const y = card.y - (card.tilt ? 17 : 8) - rise * 64 - card.pickupAge * 10
        card.view.setPosition(Math.round(card.x), Math.round(y))
        card.view.setAlpha(Math.min(1, (pickupDuration - card.pickupAge) / .23))
        continue
      }
      card.age += dt
      const duration = card.tilt ? bossDropDuration : dropDuration
      const t = Math.min(1, card.age / duration)
      const x = Phaser.Math.Linear(card.from.x, card.x, t)
      const baseY = Phaser.Math.Linear(card.from.y, card.y, t)
      const lift = card.tilt ? 17 + Math.sin(Math.max(0, card.age - duration) * 6) * 2 : 8
      const y = baseY - lift - (1 - t) * 18 - Math.sin(t * Math.PI) * card.arc
      card.view.setPosition(Math.round(x), Math.round(y))
      if (card.tilt) card.icon.setAngle(card.tilt - Math.sign(card.tilt) * (1 - t) * 270)
      if (t === 1 && !card.label.visible) card.label.setVisible(true)
      if (t === 1 && Math.abs(player.x - card.x) <= 22 && Math.abs(player.y - card.y) <= 15) {
        card.pickupAge = 0
        pickedUp = true
        sound.play(card.model === 'B300' ? 'b300' : 'card')
      }
    }
    this.cards = this.cards.filter(card => card.view.active)
    return pickedUp
  }

  private passTurn(enemy: Enemy) {
    const index = this.enemies.indexOf(enemy)
    for (let i = 1; i <= this.enemies.length; i++) {
      const next = this.enemies[(index + i) % this.enemies.length]!
      if (!next.spec.key || !next.hp) continue
      this.activeRival = next
      if (!enemy.hp) next.timer = Math.max(next.timer, .85)
      return
    }
    this.activeRival = undefined
  }

  private warn(enemy: Enemy, player: Fighter, attackTempo: number) {
    const { spec, combo } = enemy
    const move = currentMove(enemy)
    const scale = spec.key ? 1 : spec.name ? bossWindupScale : 1
    enemy.phase = 'warning'
    enemy.face = facing(player.x - enemy.x)
    enemy.timer = windup[move] * scale / attackTempo * (combo?.enraged ? .88 : 1)
    enemy.lane = move === 'stomp' ? enemy.y : player.y
    if (move === 'charge') {
      const distance = Math.abs(player.x - enemy.x)
      enemy.endX = clamp(enemy.x + enemy.face * clamp(distance + 39, 78, 198), this.bounds.min, this.bounds.max)
    } else if (move !== 'shot' && move !== 'triple' && move !== 'fan') {
      enemy.endX = move === 'stomp' ? enemy.x : player.x
      enemy.zones = attackZones(move, enemy.endX, enemy.lane, this.bounds)
    }
    if (combo) {
      const name = skillNames[combo.steps[combo.index]!]
      enemy.label?.setText(`${name} ${combo.index + 1}/${combo.steps.length}`).setColor(combo.enraged ? '#ff9cbb' : '#ffdc99')
    }
    enemy.spent = false
    sound.play('warning')
  }

  private updateEnemy(enemy: Enemy, dt: number, player: Fighter) {
    if (!enemy.hp) return
    const { spec } = enemy
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt)
    if (spec.key && enemy !== this.activeRival) {
      enemy.face = facing(player.x - enemy.x)
      enemy.y = approach(enemy.y, spec.y, 36 * dt)
      return
    }
    if (enemy.phase === 'enter') {
      enemy.x = approach(enemy.x, spec.x, entranceSpeed * dt)
      if (enemy.x === spec.x) enemy.phase = 'approach'
      return
    }
    const tempo = spec.tempo ?? 1
    const attackTempo = 1 + (tempo - 1) * .5
    const move = currentMove(enemy)
    enemy.timer -= dt
    if (enemy.phase === 'approach') {
      const dx = player.x - enemy.x
      const distance = Math.abs(dx)
      enemy.face = facing(dx)
      const attackRange = move === 'charge' ? 162 : move === 'stomp' ? 84 : 245
      if (distance < attackRange && enemy.timer <= 0) {
        const attack = currentAttack(enemy)
        if (typeof attack !== 'string') {
          // Commit to the whole chain before showing its first warning.
          const phaseTwo = enraged(enemy)
          enemy.combo = { steps: phaseTwo ? attack.enraged : attack.normal, index: 0, enraged: phaseTwo }
        }
        this.warn(enemy, player, attackTempo)
      } else {
        const chaseRange = move === 'charge' || move === 'stomp' ? 72 : 120
        if (distance > chaseRange) enemy.x = approach(enemy.x, player.x, 76 * tempo * dt)
        enemy.y = approach(enemy.y, player.y, 49 * tempo * dt)
      }
    } else if (enemy.phase === 'warning') {
      if (move === 'leap') {
        if (airborne(enemy)) {
          const t = 1 - Math.max(0, enemy.timer) / Math.min(leapFlight, enemy.timer + dt)
          enemy.x = Phaser.Math.Linear(enemy.x, enemy.endX, t)
          enemy.y = Phaser.Math.Linear(enemy.y, enemy.lane, t)
        }
      } else if (!enemy.combo) enemy.y = approach(enemy.y, enemy.lane, 170 * tempo * dt)
      if (enemy.timer > 0) return
      if (move === 'charge') {
        enemy.phase = 'charge'
        enemy.y = enemy.lane
        sound.play('charge')
      } else if (move === 'shot' || move === 'triple' || move === 'fan') {
        this.fire(enemy, move)
        this.recover(enemy, .78 / attackTempo)
      } else {
        // Resolve once at the end of the warning. The flash is only an afterimage.
        enemy.phase = 'pulse'
        enemy.timer = impactDuration
        if (enemy.zones.some(zone => zone.contains(player.x, player.y))) {
          this.effects.hurt(spec.damage, facing(player.x - enemy.x))
        }
        for (const zone of enemy.zones) {
          const y = zone instanceof Phaser.Geom.Rectangle ? zone.centerY : enemy.lane
          const x = zone instanceof Phaser.Geom.Rectangle && zone.width < zone.height ? zone.centerX : enemy.endX
          this.effects.burst(x, y, bulletColor, 14, 105)
        }
        sound.play(enemy.combo || move === 'leap' || move === 'stomp' ? 'land' : 'spit')
      }
    } else if (enemy.phase === 'pulse') {
      if (enemy.timer > 0) return
      const { combo } = enemy
      if (combo && combo.index + 1 < combo.steps.length) {
        combo.index++
        this.warn(enemy, player, attackTempo)
      } else {
        if (combo) enemy.label?.setText(spec.name!).setColor('#effaf4')
        this.recover(enemy, move === 'leap' ? 1.25 : combo?.enraged ? .48 : .78 / attackTempo)
      }
    } else if (enemy.phase === 'charge') {
      const from = enemy.x
      enemy.x = approach(enemy.x, enemy.endX, 316 * tempo * dt)
      if (!enemy.spent && player.x >= Math.min(from, enemy.x) - 20 && player.x <= Math.max(from, enemy.x) + 20
        && Math.abs(player.y - enemy.y) <= chargeRadius) {
        enemy.spent = true
        this.effects.hurt(spec.damage, enemy.face)
      }
      if (enemy.x === enemy.endX) this.recover(enemy, .88 / attackTempo)
    } else if (enemy.timer <= 0) {
      enemy.combo = undefined
      enemy.moveIndex = (enemy.moveIndex + 1) % spec.moves.length
      enemy.phase = 'approach'
      enemy.timer = spec.key ? .4 : .21 / attackTempo
      if (enemy === this.activeRival) this.passTurn(enemy)
    }
  }

  private fire(enemy: Enemy, move: 'shot' | 'triple' | 'fan') {
    const { x, lane, face, spec } = enemy
    const { forward, lateral } = projectileSpeeds(spec)
    const origin = { x: x + 8 * face, vx: forward * face, damage: spec.damage }
    for (const y of attackLanes(move, lane)) {
      this.bullets.push({ ...origin, y, vy: 0 })
      this.effects.burst(origin.x, y - 18, bulletColor, 7, 48)
    }
    if (move === 'fan') {
      this.bullets.push({ ...origin, y: lane, vy: -lateral }, { ...origin, y: lane, vy: lateral })
    }
    sound.play('spit')
  }

  private recover(enemy: Enemy, time: number) {
    // Adjacent repeats form a pair. Re-aim and warn again, then leave a longer opening.
    const { moves } = enemy.spec
    const index = enemy.moveIndex
    const move = currentMove(enemy)
    enemy.zones = []
    enemy.phase = 'recover'
    enemy.timer = moves[index + 1] === move ? .16 : moves[index - 1] === move ? time + .38 : time
  }

  private drawWarning(g: Phaser.GameObjects.Graphics, enemy: Enemy) {
    const { x, lane, face, endX, timer } = enemy
    const move = currentMove(enemy)
    const { min, max } = this.bounds
    const flash = timer < .2
    const stripe = (from: number, to: number, y: number, radius: number) => {
      const left = Math.min(from, to), width = Math.abs(to - from)
      g.fillStyle(danger, flash ? .47 : .29).fillRect(left, y - radius, width, 2 * radius)
      g.lineStyle(1, flash ? 0xffc198 : danger, .88).strokeRect(left, y - radius, width, 2 * radius)
    }
    if (enemy.zones.length) {
      drawZones(g, enemy.zones, timer, false)
    } else if (move === 'charge') {
      stripe(x - face * 20, endX + face * 20, lane, chargeRadius)
      for (let i = 0; i < 2; i++) {
        const tip = endX + face * (12 - i * 9)
        g.lineStyle(2, 0xffdfb1, .95).beginPath().moveTo(tip - face * 5, lane - 6)
          .lineTo(tip, lane).lineTo(tip - face * 5, lane + 6).strokePath()
      }
    } else {
      const end = face === 1 ? max + 16 : min - 16
      for (const y of attackLanes(move, lane)) {
        stripe(x - face * 2, end, y, bulletRadius)
        if (y !== lane) g.lineStyle(2, 0xffd3a3, .9).strokeCircle(x + 8 * face, y, 6)
      }
      if (move === 'fan') {
        const origin = x + face * 8
        const { forward, lateral } = projectileSpeeds(enemy.spec)
        const slope = lateral / forward
        for (const sign of [-1, 1]) {
          const edge = sign < 0 ? arenaFloor.min : arenaFloor.max
          const span = Math.min(Math.abs(end - origin), Math.abs(edge - lane) / slope)
          g.lineStyle(2, danger, .85).lineBetween(origin, lane, origin + face * span, lane + sign * slope * span)
        }
      }
    }
  }

  draw(ground: Phaser.GameObjects.Graphics, front: Phaser.GameObjects.Graphics) {
    for (const card of this.cards) {
      if (!card.tilt || card.pickupAge !== undefined || card.age < bossDropDuration) continue
      ground.fillStyle(0x091121, .62).fillEllipse(card.x, card.y, 22, 5)
    }
    const rivalLabels: Phaser.GameObjects.Text[] = []
    for (const enemy of this.enemies) {
      const { x, y, hp, face, spec, sprite, label, phase } = enemy
      if (!hp && (!sprite.visible || sprite.alpha === 0)) continue
      if (enemy.fall) {
        enemy.fall.draw(sprite, ground, spec.size ?? 1)
        continue
      }
      const jumping = airborne(enemy)
      const lift = jumping ? -64 * Math.sin(Math.PI * enemy.timer / leapFlight)
        : phase === 'enter' || phase === 'approach' ? Math.round(Math.sin(this.age * 17 + spec.x) * 1.7) : 0
      const scale = spec.size ?? 1
      ground.fillStyle(0x080d18, .64 * sprite.alpha).fillEllipse(x, y + 2, Math.min(100, sprite.width * scale * .82), 8)
      const nativeFace = spec.art === 'showdown-carbon' ? 1 : -1
      sprite.setPosition(Math.round(x), Math.round(y + lift)).setDepth(jumping ? 400 : y).setFlipX(face !== nativeFace)
        .setScale(scale * (phase === 'charge' ? 1.08 : 1), scale).setAngle(phase === 'charge' ? 8 * face : 0)
      if (enemy.hitFlash > .055 && hp) sprite.setTintFill(0xffddd1)
      else if (phase === 'warning') sprite.setTint(0xffb49e)
      else sprite.clearTint()
      const top = y + Math.min(0, lift) - sprite.displayHeight
      if (label) {
        label.setPosition(x, top - (spec.name ? 4 : 9))
        if (spec.key && hp) {
          // Stagger crowded names and leave room above each for the warning marker.
          const half = label.width / 2
          label.x = clamp(x, half + 4, this.scene.cameras.main.displayWidth - half - 4)
          for (const other of rivalLabels) {
            if (Math.abs(label.x - other.x) < half + other.width / 2 + 4) {
              label.y = Math.min(label.y, other.y - other.height - 11)
            }
          }
          rivalLabels.push(label)
        }
      }
      if (!spec.name && hp && hp < spec.hp) {
        front.fillStyle(0x0c1425, .9).fillRect(x - 13, top - 6, 26, 4)
        front.fillStyle(0xffc476).fillRect(x - 12, top - 5, 24 * hp / spec.hp, 2)
      }
      if (phase === 'warning') {
        this.drawWarning(ground, enemy)
        const tip = label ? label.y - label.height - 1 : top - 16
        front.fillStyle(danger).fillTriangle(x - 5, tip - 7, x + 5, tip - 7, x, tip)
      } else if (phase === 'pulse') {
        drawZones(ground, enemy.zones, enemy.timer, true)
      }
    }
    if (this.bubble) {
      const { x, y, face } = this.bubble
      const cy = y - heroArt.mouthHeight
      ground.fillStyle(0x77eaff, .48).fillEllipse(x, y, 15, 4)
      front.fillStyle(0x29bdff, .48).fillCircle(x, cy, 9)
      front.lineStyle(2, 0x89edff).strokeCircle(x, cy, 9)
      front.fillStyle(0xffffff).fillCircle(x - 3, cy - 4, 2)
      front.fillStyle(0xb1ffed).fillCircle(x + 4, cy + 4, 1.5)
      front.lineStyle(1, 0x89edff, .8).strokeCircle(x - 15 * face, cy - 2, 2).strokeCircle(x - 21 * face, cy + 3, 1)
    }
    for (const { x, y, vx, vy } of this.bullets) {
      ground.fillStyle(danger, .69).fillEllipse(x, y, 13, 5)
      front.lineStyle(2, danger, .67).lineBetween(x - vx * .059, y - 18 - vy * .059, x, y - 18)
      front.fillStyle(danger, .37).fillCircle(x, y - 18, 8)
      front.fillStyle(bulletColor).fillCircle(x, y - 18, 4)
      front.fillStyle(0xfff4d5).fillCircle(x + facing(vx), y - 19, 2)
    }
    return rivalLabels
  }
}
