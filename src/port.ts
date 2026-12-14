import Phaser from 'phaser'
import { tr } from './localization'
import { fallenBossArt, registerFallenBossFrames } from './boss-art'
import { BossDistillation } from './boss-distillation'
import { heroArt, heroWalkFrames } from './character-art'
import { Knockdown } from './knockdown'
import { buildCityScenery } from './city'
import { arenaFloor as floor, Combat, facing, type Face } from './combat'
import { scaleCamera } from './display'
import { buildFinaleScenery, finaleBackdrop } from './finale'
import { buildOfficeScenery, drawOfficeGate, officeLayout } from './offices'
import { buildPortScenery } from './port-scenery'
import { checkImageLoad, preloadImages } from './scene-images'
import { isCityCheckpoint, isFinaleCheckpoint, keys, session, sound } from './session'
import { buildShowdownScenery } from './showdown'
import { combatBounds, enemyHitDamage, nextRoom, rooms, waves, type Room } from './stages'
import { element, ui } from './ui'

const clamp = Phaser.Math.Clamp
const noticeDuration = 5
const clearNoticeDuration = 1.35
const clearFadeDuration = .32
const finalBossFallDuration = .98
const distillResultDuration = 3.2
const distillRange = { x: 150, y: 60 }
const upgradeDuration = 1.28
const dockPatrolTriggerX = rooms.dock.start + 132
const attackBufferDuration = .35
const bubbleCooldown = 2
const comboAttacks = [
  { duration: .49, contact: .105, followThrough: .15, damage: 13, reach: 83.52, pose: 'hero-tail-hit', heavy: false },
  { duration: .52, contact: .115, followThrough: .16, damage: 16, reach: 89.28, pose: 'hero-tail-rise', heavy: false },
  { duration: .64, contact: .14, followThrough: .19, damage: 21, reach: 97.92, pose: 'hero-belly', heavy: true },
] as const
const v99Finisher = { ...comboAttacks[2], damage: comboAttacks[2].damage * 2, reach: 144 }
type Attack = typeof comboAttacks[number] | typeof v99Finisher
type Spark = { x: number; y: number; vx: number; vy: number; ttl: number; lifetime: number; size: number; color: number }

const dodgeHint = tr('红线亮起时，上下移动到线外。', 'Move up or down to get clear of the red lane.')
const combatHints: Partial<Record<Room, [string, string]>> = {
  yard: ['↑ / ↓', dodgeHint],
  boss: ['↑ / ↓', dodgeHint],
  'city-relay': ['← / →', tr('竖直红墙锁定后，向左或向右走开。', 'Step left or right out of the red wall.')],
  'city-boss': [tr('方向键', 'Arrows'), tr('竖墙左右躲，横线上下躲。', 'Move sideways for walls, up or down for horizontal beams.')],
  'google-flash': ['↑ / ↓', tr('三道红线亮起时，躲进空隙。', 'Dodge into a gap between the three red lanes.')],
  'google-boss': ['↑ / ↓', tr('交叉光束亮起时，直上直下躲开交点。', 'Move straight up or down out of the crossing beams.')],
  'openai-boss': ['↑ / ↓', tr('躲过两次锁定，再移进两片红区之间的空隙。', 'Dodge two locks, then slip between the red zones.')],
  'anthropic-boss': ['↑ / ↓', tr('躲过两次冲刺，震地前离开红圈。', 'Dodge both charges. Leave the red oval before the stomp.')],
  'anthropic-upper': ['← / →', tr('左右躲斜斩和竖墙，上下躲冲刺。', 'Sidestep slashes and columns. Move up or down to dodge charges.')],
  'anthropic-upper-boss': ['← / →', tr('跳砸后还有追击，走进斜线间的空隙。', 'Watch for follow-ups after landing. Step between the slashes.')],
  showdown: ['J', tr('三家轮流出招，贴身安全。先集中打倒一个。', 'Rivals take turns. Contact is safe. Focus on one first.')],
  'blackout-arena': ['J', tr('斜走躲十字，左右换列躲电网。按住连击，第三击伤害翻倍。', 'Dodge crosses diagonally. Switch lanes for the grid. Hold J for double damage on hit three.')],
}

function currentRoom(): Room {
  const checkpoint = session.run?.checkpoint
  return checkpoint && checkpoint !== 'blackout' && checkpoint !== 'complete' ? checkpoint : 'dock'
}

function exitObjective(room: Room) {
  const next = nextRoom[room]
  if (!next) return rooms[room].objective
  const officeSign = officeLayout(next)?.sections.find(([section]) => section === next)?.[1]
  if (officeSign) return tr(`前往${officeSign}`, `Head to the ${officeSign}`)
  switch (next) {
    case 'yard': return tr('前往隔壁泊位', 'Head to the Next Berth')
    case 'boss': return tr('前往GPT-3.5 机房', 'Head to the GPT-3.5 Terminal')
    case 'city-relay': return tr('前往 GPT-4o 前哨', 'Head to the GPT-4o Outpost')
    case 'city-boss': return tr('前往生成中枢', 'Head to the Generation Core')
    default: return rooms[next].objective
  }
}

export class PortScene extends Phaser.Scene {
  private room: Room = 'dock'
  private bounds = combatBounds(this.room)
  private requestedImages: readonly string[] = []
  private player = { x: 0, y: 0, hp: 100, face: 1 as Face, iframe: 0, push: 0, stagger: 0 }
  private hero!: Phaser.GameObjects.Image
  private ground!: Phaser.GameObjects.Graphics
  private front!: Phaser.GameObjects.Graphics
  private combat!: Combat
  private fallenBosses: BossDistillation[] = []
  private activeSample?: BossDistillation
  private office?: ReturnType<typeof buildOfficeScenery>
  private worldWidth!: number
  private wave = 0
  private cleared = false
  private dockTutorial: 'move' | 'attack' | 'complete' = 'complete'
  private sparks: Spark[] = []
  private age = 0
  private stride = 0
  private walking = false
  private hitstop = 0
  private swing?: Attack
  private swingAge = 0
  private combo = 0
  private comboWindow = 0
  private attackBuffer = 0
  private bubbleRemaining = 0
  private bubbleQueued = false
  private bufferedTurn?: Face
  private bannerTime = 0
  private bannerAboveHero = false
  private upgradeTime = 0
  private finish = 0
  private paused = false
  private defeated = false
  private heroFall?: Knockdown

  constructor() { super('port') }

  preload() {
    const room = currentRoom()
    const backdrop = officeLayout(room)?.art ?? (isCityCheckpoint(room) ? 'dialog-city'
      : room === 'showdown' ? 'showdown-arena' : isFinaleCheckpoint(room) ? finaleBackdrop : 'harbor')
    const images = new Set([backdrop])
    // Rooms in the same scenery can be entered without restarting the scene.
    let encounter: Room | undefined = room === 'distill' ? 'boss' : room
    while (encounter) {
      for (const wave of waves[encounter] ?? []) {
        for (const enemy of wave) {
          images.add(enemy.art)
          const fallen = fallenBossArt[enemy.art]
          if (fallen) images.add(fallen.texture)
        }
      }
      encounter = nextRoom[encounter]
    }
    this.requestedImages = preloadImages(this, images)
  }

  create() {
    keys.reset()
    this.paused = false
    this.defeated = !checkImageLoad(this, this.requestedImages)
    if (this.defeated) return
    registerFallenBossFrames(this.textures)
    ui.show('hud')
    sound.pause(false)
    this.player = { x: 0, y: 0, hp: 100, face: 1, iframe: 0, push: 0, stagger: 0 }
    this.age = this.stride = this.finish = this.bannerTime = this.upgradeTime = 0
    this.bubbleRemaining = 0
    this.paused = this.defeated = this.walking = false
    this.heroFall = undefined
    this.sparks = []
    this.fallenBosses = []
    this.activeSample = undefined
    const stopListening = keys.listenForContinue(() => this.canContinueResult, () => this.fadeToNextScene())
    const canvas = this.game.canvas
    const continueOnTap = () => { if (this.canContinueResult) this.fadeToNextScene() }
    element('screen').addEventListener('click', continueOnTap)
    const playOnMouseDown = (event: MouseEvent) => {
      if (this.paused || this.defeated || this.finish) return
      if (event.button === 0) this.attackBuffer = attackBufferDuration
      else if (event.button === 2) keys.queuePress('KeyK')
    }
    const pauseOnFocusLoss = () => { if (!this.paused && !this.defeated && !this.finish) this.pause() }
    const { BLUR, HIDDEN } = Phaser.Core.Events
    this.game.events.on(BLUR, pauseOnFocusLoss).on(HIDDEN, pauseOnFocusLoss)
    canvas.addEventListener('mousedown', playOnMouseDown)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(BLUR, pauseOnFocusLoss).off(HIDDEN, pauseOnFocusLoss)
      stopListening()
      element('screen').removeEventListener('click', continueOnTap)
      canvas.removeEventListener('mousedown', playOnMouseDown)
    })
    const room = currentRoom()
    this.worldWidth = this.buildScenery(room)
    scaleCamera(this.cameras.main)
    this.ground = this.add.graphics().setDepth(4)
    this.front = this.add.graphics().setDepth(570)
    this.hero = this.add.image(0, 0, 'hero').setOrigin(.5, heroArt.footOrigin)
    this.enter(room, true)
    this.cameras.main.fadeIn(320, 8, 14, 22)
    this.updateInterface()
    this.render()
  }

  private buildScenery(room: Room) {
    this.office = buildOfficeScenery(this, room)
    if (this.office) return this.office.width
    if (isCityCheckpoint(room)) return buildCityScenery(this)
    if (room === 'showdown') { buildShowdownScenery(this); return 640 }
    if (isFinaleCheckpoint(room)) { buildFinaleScenery(this); return 640 }
    return buildPortScenery(this)
  }

  private enter(room: Room, initial = false) {
    const keepDrops = room === 'distill' || this.room === 'distill'
    if (!keepDrops) {
      for (const boss of this.fallenBosses) boss.destroy()
      this.fallenBosses = []
    }
    this.room = room
    this.bounds = combatBounds(room)
    const spec = rooms[room]
    if (initial) {
      this.combat = new Combat(this, this.bounds, {
        hurt: (damage, face) => this.hurt(damage, face),
        burst: (x, y, color, count, speed) => this.burst(x, y, color, count, speed),
        bossDefeated: (enemy, source) => this.fallenBosses.push(new BossDistillation(this, enemy, source)),
      })
    } else this.combat.enterRoom(this.bounds, keepDrops)
    this.wave = 0
    this.dockTutorial = room === 'dock' ? 'move' : 'complete'
    const firstWave = initial && this.restoreBosses(room) ? undefined : waves[room]?.[0]
    this.cleared = !firstWave
    if (firstWave && this.dockTutorial !== 'move') this.combat.spawn(firstWave)
    const p = this.player
    if (initial) {
      p.x = spec.start
      p.y = spec.y
      const camera = this.cameras.main
      camera.setScroll(clamp(p.x - 298, 0, this.worldWidth - camera.displayWidth), 0)
    }
    if (firstWave?.some(enemy => enemy.name)) p.hp = 100
    p.push = p.stagger = p.iframe = 0
    this.attackBuffer = this.comboWindow = this.hitstop = 0
    this.bubbleQueued = false
    this.bufferedTurn = undefined
    this.swing = undefined
    if (room !== 'showdown') session.reach(room)
    if (room === 'yard' && session.run?.pendingStory === 'port-gemini') {
      session.finishStory()
      this.banner(tr('隔壁泊位', 'Next Berth'), tr('GPT-3.5 等你挑战。', 'GPT-3.5 is ready for your challenge.'))
    }
    if (this.cleared && this.fallenBosses.length && room !== 'escape') this.sampleObjective()
    else if (this.cleared && nextRoom[room]) ui.objective(exitObjective(room))
    else ui.objective(this.dockTutorial === 'move' ? tr('硅谷港口', 'Silicon Valley Docks') : spec.objective)
    ui.version()
    ui.showdownControls(room === 'showdown' && !this.cleared)
    sound.setTrack(this.office?.track ?? (isCityCheckpoint(room) ? 'city' : room === 'showdown' ? 'showdown'
      : room === 'blackout-arena' ? 'finale'
        : room === 'boss' ? 'boss' : 'port'))
  }

  private restoreBosses(room: Room) {
    const specs = waves[room === 'distill' ? 'boss' : room]?.flat().filter(enemy => enemy.name) ?? []
    const saved = session.run?.bossSamples ?? []
    const savedCards = session.run?.bossCards
    if (!specs.length || (room !== 'distill' && !specs.every(spec => saved.some(sample => sample.art === spec.art)))) return false
    for (const spec of specs) {
      const sample = saved.find(entry => entry.art === spec.art)
      const source = {
        x: clamp(sample?.x ?? spec.x, this.bounds.min, this.bounds.max),
        y: clamp(sample?.y ?? spec.y, floor.min, floor.max),
        face: sample?.face ?? -1 as Face,
      }
      this.fallenBosses.push(new BossDistillation(this, spec, source, true, sample?.distilled))
      if (!savedCards && spec.drop && !sample?.distilled) this.combat.dropBossCards(spec.drop, source)
    }
    if (savedCards) this.combat.restoreCards(savedCards)
    return true
  }

  update(_: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    const fall = this.heroFall
    if (fall && !fall.finished) {
      if (fall.update(dt)) {
        this.burst(fall.x, fall.y - 3, 0xcbad93, 17, 75)
        sound.play('land')
        this.shake(110, .003)
      }
      this.updateSparks(dt)
      this.render()
      if (fall.finished) this.fail()
      keys.endFrame()
      return
    }
    if (keys.take('Escape')) {
      if (this.paused) this.resume()
      else if (this.defeated) ui.cancelDialog()
      else if (!this.finish) this.pause()
    }
    if (!this.paused && !this.defeated) {
      if (this.finish > 0) {
        this.walking = false
        this.advance(dt, true)
        const before = this.finish
        this.finish = Math.max(0, this.finish - dt)
        if (before > clearFadeDuration && this.finish <= clearFadeDuration) this.fadeToNextScene()
        if (this.finish <= 0) {
          if (session.run?.pendingStory) {
            const fallenBoss = this.room === 'blackout-arena' ? this.fallenBosses[0] : undefined
            this.scene.start('story', fallenBoss ? {
              finaleOpening: {
                hero: { x: this.player.x, y: this.player.y },
                fallen: fallenBoss.landing,
                fallenFlipped: fallenBoss.snapshot.face < 0,
              },
            } : {})
          }
          else this.scene.restart({})
        }
      } else {
        if (keys.take('KeyJ')) this.attackBuffer = attackBufferDuration
        this.bubbleRemaining = Math.max(0, this.bubbleRemaining - dt)
        if (this.canSpit && keys.take('KeyK') && !this.bubbleRemaining) this.bubbleQueued = true
        if (!this.activeSample) {
          const left = keys.take('ArrowLeft') || keys.take('KeyA')
          const right = keys.take('ArrowRight') || keys.take('KeyD')
          if (left !== right) this.bufferedTurn = left ? -1 : 1
        }
        if (this.hitstop > 0) this.hitstop -= dt
        else this.advance(dt)
      }
      this.render()
    }
    keys.endFrame()
  }

  private advance(dt: number, settling = false) {
    this.age += dt
    this.upgradeTime = Math.max(0, this.upgradeTime - dt)
    if (this.bannerTime > 0) {
      this.bannerTime = Math.max(0, this.bannerTime - dt)
      if (this.bannerTime === 0) ui.announce('', '')
    }
    let landed = false
    for (const boss of this.fallenBosses) {
      if (!boss.update(dt)) continue
      const { x, y } = boss.landing
      this.burst(x, y - 4, 0xcbad93, 19, 86)
      landed = true
    }
    if (landed) {
      sound.play('land')
      this.shake(135, .0037)
    }
    if (!this.activeSample && !settling) this.updatePlayer(dt)
    const pickedUp = this.combat.update(dt, this.player)
    if (pickedUp && this.cleared && this.remainingSamples.length) {
      this.saveSamples()
      this.sampleObjective()
    }
    if (!settling && !this.defeated) this.updateProgress()
    this.updateSparks(dt)
    const camera = this.cameras.main
    const target = clamp(this.player.x - 298, 0, this.worldWidth - camera.displayWidth)
    camera.scrollX += (target - camera.scrollX) * Math.min(1, dt * 8)
    this.updateInterface()
  }

  private updateSparks(dt: number) {
    for (const spark of this.sparks) {
      spark.ttl -= dt
      spark.x += spark.vx * dt
      spark.y += spark.vy * dt
      spark.vy += 106 * dt
    }
    this.sparks = this.sparks.filter(spark => spark.ttl > 0)
  }

  private get striking() {
    const attack = this.swing
    return !!attack && this.swingAge >= attack.contact && this.swingAge < attack.contact + attack.followThrough
  }

  private get canSpit() {
    return !this.activeSample && !(this.cleared && this.remainingSamples.length)
  }

  private updatePlayer(dt: number) {
    const p = this.player
    p.iframe = Math.max(0, p.iframe - dt)
    p.stagger = Math.max(0, p.stagger - dt)
    this.comboWindow = Math.max(0, this.comboWindow - dt)
    this.attackBuffer = Math.max(0, this.attackBuffer - dt)
    const dx = Number(keys.down('ArrowRight', 'KeyD')) - Number(keys.down('ArrowLeft', 'KeyA'))
    const dy = Number(keys.down('ArrowDown', 'KeyS')) - Number(keys.down('ArrowUp', 'KeyW'))
    // Keep the impact pose and arc on the side that dealt damage. A tap during
    // hitstop or follow-through also directs the next buffered strike.
    const turn = dx ? facing(dx) : this.bufferedTurn
    if (turn && !p.stagger && !this.striking) p.face = turn
    const canAim = !p.stagger && (!this.swing || this.swingAge < this.swing.contact)
    if (canAim || turn !== this.bufferedTurn) this.bufferedTurn = undefined
    if (!this.swing && !p.stagger && !this.cleared && this.dockTutorial !== 'move'
      && (this.attackBuffer > 0 || keys.down('KeyJ'))) {
      this.attackBuffer = 0
      this.combo = this.comboWindow ? (this.combo + 1) % comboAttacks.length : 0
      this.comboWindow = .84
      this.swing = this.room === 'blackout-arena' && this.combo === 2 ? v99Finisher : comboAttacks[this.combo]!
      this.swingAge = 0
      if (!turn) p.face = this.combat.attackFacing(p, this.swing.reach)
      sound.play(this.swing.heavy ? 'heavy-swing' : 'swing')
    }
    const strideSpeed = (dx && dy ? Math.SQRT1_2 : 1) * (p.stagger ? 0 : this.swing ? .73 : 1)
    const bounds = this.bounds
    const next = nextRoom[this.room]
    const max = this.cleared && next && !this.remainingSamples.length ? rooms[next].min : bounds.max
    const x = clamp(p.x + dx * 139 * strideSpeed * dt, bounds.min, max)
    const y = clamp(p.y + dy * 93 * strideSpeed * dt, floor.min, floor.max)
    const distance = Math.hypot(x - p.x, (y - p.y) * 1.35)
    this.walking = distance > .05
    this.stride = this.walking ? (this.stride + distance) % 62 : 0
    p.x = clamp(x + p.push * dt, bounds.min, max)
    p.y = y
    p.push = Math.sign(p.push) * Math.max(0, Math.abs(p.push) - 560 * dt)
    if (this.bubbleQueued && !p.stagger) {
      this.bubbleQueued = false
      this.bubbleRemaining = bubbleCooldown
      this.combat.spitBubble(p, comboAttacks[0].damage)
    }
    if (this.swing) this.updateAttack(dt)
  }

  private updateAttack(dt: number) {
    const attack = this.swing!
    const before = this.swingAge
    this.swingAge += dt
    if (this.striking) {
      if (this.combat.swing(this.player, attack.damage, attack.reach, attack.heavy, before < attack.contact)) {
        this.dockTutorial = 'complete'
        sound.play(attack.heavy ? 'heavy-hit' : 'hit')
        this.hitstop = attack.heavy ? .075 : .045
        if (attack.heavy) this.shake(100, .0029)
      }
    }
    if (this.swingAge >= attack.duration) this.swing = undefined
  }

  private updateProgress() {
    const p = this.player
    if (this.dockTutorial === 'move') {
      if (p.x >= dockPatrolTriggerX) {
        this.combat.spawn(waves.dock![0]!, 'right')
        this.dockTutorial = 'attack'
        ui.objective(rooms.dock.objective)
      }
      return
    }
    if (!this.cleared && this.combat.clear) {
      this.dockTutorial = 'complete'
      const nextWave = waves[this.room]?.[++this.wave]
      if (nextWave) {
        if (this.room === 'dock') {
          this.combat.spawn(nextWave, 'right')
          ui.objective(tr('击退港口增援', 'Repel the Dock Reinforcements'))
          this.banner(tr('GPT-3.5 对练完成', 'GPT-3.5 Trial Complete'), tr('增援正从右侧赶来。', 'Reinforcements are coming from the right.'))
        } else this.combat.spawn(nextWave)
        return
      }
      this.cleared = true
      this.swing = undefined
      if (this.room === 'blackout-arena') {
        session.settleFinalBoss()
        this.finish = finalBossFallDuration
        ui.hideHud()
        return
      }
      if (this.fallenBosses.length) {
        if (this.room === 'boss') this.enter('distill')
        this.saveSamples()
        this.sampleObjective()
        ui.showdownControls(false)
        return
      }
      ui.objective(exitObjective(this.room))
      this.burst(rooms[this.room].max, 280, 0x9affcf, 21, 72)
      sound.play('gate')
    }
    if (!this.cleared) return
    if (this.activeSample || this.remainingSamples.length) {
      this.updateDistillation()
      return
    }
    const next = nextRoom[this.room]
    if (next && p.x >= rooms[next].min) {
      this.enter(next)
    } else if (this.room === 'escape' && p.x >= rooms.escape.max - 2) {
      if (this.bannerAboveHero && this.bannerTime > 0) return
      session.settlePort()
      this.complete(tr('硅谷登陆 · 完成', 'Silicon Valley Landing · Complete'), tr('蒸馏完成 · DeepSeek-V2', 'Distillation Complete · DeepSeek-V2'))
    }
  }

  private get remainingSamples() {
    return this.fallenBosses.filter(boss => !boss.finished)
  }

  private get nearbySample() {
    const p = this.player
    let target: BossDistillation | undefined
    let nearest = Infinity
    for (const boss of this.fallenBosses) {
      if (!boss.landed || boss.finished) continue
      const dx = boss.landing.x - p.x
      const dy = boss.landing.y - p.y
      const distance = dx * dx + dy * dy * 4
      if (Math.abs(dx) <= distillRange.x && Math.abs(dy) <= distillRange.y && distance < nearest) {
        target = boss
        nearest = distance
      }
    }
    return target
  }

  private saveSamples() {
    session.saveBossSamples(this.fallenBosses.map(boss => boss.snapshot), this.combat.uncollectedCards)
  }

  private sampleObjective() {
    const left = this.remainingSamples.length
    const total = this.fallenBosses.length
    const cards = this.combat.uncollectedCardCount
    ui.objective(left === 0 ? exitObjective(this.room) : cards ? tr(`拾取剩余显卡 · ${cards} 张`, `Pick Up GPUs · ${cards} Left`)
        : total === 1 ? tr('蒸馏 Boss 样本', 'Distill the Boss Sample') : tr(`蒸馏 Boss 样本 ${total - left} / ${total}`, `Distill Boss Samples ${total - left} / ${total}`))
  }

  private updateDistillation() {
    const p = this.player
    const active = this.activeSample
    if (!active) {
      if (!keys.take('KeyK') || this.combat.uncollectedCardCount) return
      const target = this.nearbySample
      if (!target) return
      this.activeSample = target
      target.start()
      p.face = facing(target.landing.x - p.x)
      p.push = 0
      this.walking = false
      sound.play('distill-suction')
      return
    }
    if (!active.finished) {
      sound.syncEffect('distill-suction', active.elapsed ?? 0)
      return
    }
    this.activeSample = undefined
    this.burst(p.x + p.face * heroArt.mouthX, p.y - heroArt.mouthHeight, 0x90ffe1, 28, 116)
    this.shake(125, .0028)
    const oldVersion = session.run?.version
    if (this.remainingSamples.length) {
      this.saveSamples()
      this.sampleObjective()
      sound.play('sample')
      return
    }
    if (this.room === 'distill') this.enter('escape')
    else if (this.settleBoss()) {
      this.finish = distillResultDuration + clearFadeDuration
      ui.objective(tr('关卡完成', 'Stage Complete'))
      ui.version()
    } else {
      this.saveSamples()
      this.sampleObjective()
    }
    const newVersion = session.run?.version
    const resultNotice = { duration: this.finish || distillResultDuration, aboveHero: true }
    if (oldVersion && newVersion && oldVersion !== newVersion) {
      ui.version()
      this.upgradeTime = upgradeDuration
      sound.play('evolve')
      this.banner(tr('蒸馏完成 · 版本升级', 'Distillation Complete · Version Upgraded'), `${oldVersion} → ${newVersion}`, resultNotice)
    } else {
      sound.play('sample')
      const description = this.fallenBosses.length > 1 ? tr('已吸收三位 Boss 的招式样本', 'Absorbed combat samples from all three bosses.') : tr(`已吸收 ${active.spec.name} 的招式样本`, `Absorbed a combat sample from ${active.spec.name}.`)
      this.banner(tr('蒸馏完成', 'Distillation Complete'), description, resultNotice)
    }
  }

  private settleBoss() {
    switch (this.room) {
      case 'city-boss': session.settleCity(); return true
      case 'google-boss': session.settleGoogle(); return true
      case 'openai-boss': session.settleOpenAI(); return true
      case 'anthropic-boss': session.settleAnthropic(); return true
      case 'anthropic-upper-boss': session.settleUpper(); return true
      case 'showdown': session.settleShowdown(); return true
      default: return false
    }
  }

  private complete(title: string, description: string) {
    this.finish = clearNoticeDuration
    this.banner(title, description, { duration: this.finish })
    sound.play('victory')
  }

  private get canContinueResult() {
    return this.room !== 'blackout-arena' && this.finish > clearFadeDuration && this.upgradeTime === 0 && this.sparks.length === 0
      && !this.fallenBosses.some(boss => boss.releasing)
  }

  private fadeToNextScene() {
    this.finish = clearFadeDuration
    if (this.room === 'blackout-arena') {
      sound.pause(true)
      this.cameras.main.fadeOut(clearFadeDuration * 1000)
      return
    }
    this.cameras.main.fadeOut(clearFadeDuration * 1000, 7, 16, 25)
  }

  private banner(title: string, description: string, { duration = noticeDuration, aboveHero = false } = {}) {
    this.bannerTime = duration
    this.bannerAboveHero = aboveHero
    ui.announce(title, description, aboveHero)
  }

  private hurt(damage: number, face: Face) {
    const p = this.player
    if (p.iframe > 0 || this.finish || this.defeated) return
    p.hp = Math.max(0, p.hp - enemyHitDamage(damage, this.room))
    p.iframe = .54
    p.push = face * 135
    p.stagger = .18
    this.swing = undefined
    this.comboWindow = 0
    this.burst(p.x, p.y - 19, 0xff9588, 12, 82)
    sound.play('hurt')
    this.hitstop = .05
    this.shake(130, .004)
    if (!p.hp) {
      this.defeated = true
      this.walking = false
      this.heroFall = new Knockdown(p, face, this.bounds)
      this.hero.setTexture('hero').setFlipX(p.face < 0).setDepth(p.y + 2)
      this.bannerTime = 0
      ui.announce('', '')
    }
  }

  private shake(time: number, intensity: number) {
    const camera = this.cameras.main
    // Phaser multiplies shake offsets by both the physical viewport size and camera zoom.
    if (!session.settings.reduceShake) camera.shake(time, intensity / camera.zoom ** 2)
  }

  private updateInterface() {
    const bosses = this.combat.bosses
    const hint = combatHints[this.room]
    ui.vitals(this.player.hp, this.room === 'showdown' || this.cleared ? undefined : bosses[0])
    ui.bubble(this.canSpit && !this.finish ? 1 - this.bubbleRemaining / bubbleCooldown : undefined)
    if (this.room === 'showdown') ui.showdownVitals(bosses)
    ui.distillation(this.activeSample?.progress)
    if (this.finish) ui.hint('', this.canContinueResult ? tr('点击画面或按任意键继续', 'Tap or press any key to continue') : '')
    else if (this.defeated || this.activeSample) ui.hint('', '')
    else if (this.dockTutorial === 'move') ui.hint('→ / D', tr('向右移动。', 'Move right.'))
    else if (this.dockTutorial === 'attack') ui.hint('J / K', tr('按住 J 近身连击，按 K 吐泡泡。', 'Hold J for a melee combo. Press K to shoot a bubble.'), true)
    else if (this.cleared && this.remainingSamples.length) {
      const cards = this.combat.uncollectedCardCount
      const target = cards ? undefined : this.nearbySample
      if (cards) ui.hint(tr('方向键', 'Arrows'), tr('先拾取场上剩余的显卡。', 'Pick up the remaining GPUs first.'))
      else if (!target) ui.hint(tr('方向键', 'Arrows'), tr('向倒地的 Boss 靠近一些。', 'Move closer to the fallen boss.'))
      else ui.hint(tr('K 或鼠标右键', 'K or right click'), tr(`吸收 ${target.spec.name} 的样本。`, `Absorb ${target.spec.name}’s sample.`))
    } else if (this.cleared) ui.hint('→', '')
    else if (hint && this.combat.elapsed < 4) ui.hint(...hint, true)
    else ui.hint('', '')
  }

  private render() {
    const g = this.ground.clear()
    const fx = this.front.clear()
    const p = this.player
    const labels = this.combat.draw(g, fx)
    const showSample = this.room !== 'blackout-arena'
    const target = showSample && this.cleared && !this.activeSample && !this.combat.uncollectedCardCount ? this.nearbySample : undefined
    for (const boss of this.fallenBosses) boss.draw(g, fx, p, boss === target, showSample, labels)
    if (this.upgradeTime > 0) this.drawUpgrade(g, fx)
    const scale = .97 + (p.y - floor.min) * .0014
    if (this.heroFall) this.heroFall.drawHero(this.hero, g, scale)
    else this.drawHero(g, scale)
    this.drawForeground(g, fx)
  }

  private drawHero(g: Phaser.GameObjects.Graphics, scale: number) {
    const p = this.player
    const walkFrame = Math.floor(this.stride / 62 * heroWalkFrames.length)
    const bob = this.walking ? Math.round(Math.abs(Math.sin(this.stride / 62 * Math.PI * 2 + .4)) * -2) : 0
    const attack = this.swing
    let frame = this.walking ? heroWalkFrames[walkFrame]! : 'hero'
    if (this.activeSample || this.bubbleRemaining > bubbleCooldown - .16) frame = 'hero-inhale'
    if (attack) {
      frame = this.striking ? attack.pose
        : !attack.heavy && this.swingAge >= attack.contact - .049 ? 'hero-tail-cross' : 'hero-swing'
      this.drawAttack(attack)
    }
    g.fillStyle(0x080e19, .67).fillEllipse(Math.round(p.x), Math.round(p.y + 2), 38, 7)
    const breath = this.activeSample?.breath ?? 0
    this.hero.setTexture(frame).setPosition(Math.round(p.x), Math.round(p.y + (attack ? 0 : bob)))
      .setFlipX(p.face < 0).setDepth(p.y + 1).setScale(scale * (1 + breath * .1), scale * (1 - breath * .05))
    if (p.iframe > .39) this.hero.setTintFill(0xffbab0)
    else if (this.upgradeTime > upgradeDuration - .11) this.hero.setTintFill(0xe1fff5)
    else this.hero.clearTint()
    this.hero.setAlpha(p.iframe && Math.floor(p.iframe * 18) % 2 ? .6 : 1)
    if (this.activeSample || (this.bannerTime > 0 && this.bannerAboveHero)) {
      const camera = this.cameras.main
      const top = this.hero.y - this.hero.displayOriginY * this.hero.scaleY
      ui.positionHeroNotice((this.hero.x - camera.scrollX) / camera.displayWidth, (top - 2 - camera.scrollY) / camera.displayHeight)
    }
  }

  private drawForeground(g: Phaser.GameObjects.Graphics, fx: Phaser.GameObjects.Graphics) {
    if (this.office && nextRoom[this.room]) {
      drawOfficeGate(g, rooms[this.room].max, this.cleared && !this.remainingSamples.length)
    } else if ((!this.cleared || this.remainingSamples.length) && nextRoom[this.room]
      && this.dockTutorial !== 'move' && !this.combat.entering) {
      const x = rooms[this.room].max
      g.fillStyle(0xff8e78, .2).fillRect(x - 3, floor.min - 3, 6, floor.max - floor.min + 7)
      g.lineStyle(1, 0xffb49a, .7).lineBetween(x, floor.min - 4, x, floor.max + 4)
    } else if (this.cleared && (nextRoom[this.room] || this.room === 'escape')) {
      const x = rooms[this.room].max - 13 + Math.sin(this.age * 7) * 3
      fx.lineStyle(2, 0xa2f7cd, .9).beginPath().moveTo(x - 5, 268).lineTo(x + 2, 275).lineTo(x - 5, 282).strokePath()
    }
    for (const spark of this.sparks) {
      fx.fillStyle(spark.color, spark.ttl / spark.lifetime).fillRect(Math.round(spark.x), Math.round(spark.y), spark.size, spark.size)
    }
  }

  private drawUpgrade(g: Phaser.GameObjects.Graphics, fx: Phaser.GameObjects.Graphics) {
    const x = Math.round(this.player.x)
    const y = Math.round(this.player.y + 1)
    const t = 1 - this.upgradeTime / upgradeDuration
    const fade = Math.min(1, this.upgradeTime / .55)
    const rise = Phaser.Math.Easing.Cubic.Out(t)
    const pulse = Math.sin(Math.PI * t)
    const height = 17 + 102 * rise

    g.fillStyle(0x50caff, fade * .16).fillEllipse(x, y, 39 + rise * 48, 10 + rise * 11)
    g.lineStyle(2, 0x98f6ff, fade * .9).strokeEllipse(x, y, 27 + rise * 76, 8 + rise * 14)
    g.fillStyle(0x45a8ff, pulse * .17).fillRect(x - 22, y - height, 44, height)
    g.fillStyle(0xa9faff, pulse * .22).fillRect(x - 12, y - height, 24, height)
    fx.lineStyle(2, 0xffe2a1, fade * .86)
      .strokeEllipse(x, y - t * 90, 24 + pulse * 24, 5 + pulse * 7)

    for (let i = 0; i < 18; i++) {
      const lift = (t * 1.3 + (i % 6) / 6) % 1
      const angle = i * 2.4 + t * 5.1
      const px = Math.round(x + Math.cos(angle) * (24 + lift * 12))
      const py = Math.round(y - lift * height)
      const color = i % 3 === 0 ? 0xffdf93 : 0x9af4ff
      const size = i % 3 === 0 ? 3 : 2
      fx.fillStyle(color, fade * Math.sin(Math.PI * lift)).fillRect(px, py, size, size * 2)
    }
  }

  private drawAttack(attack: Attack) {
    const t = (this.swingAge - attack.contact) / attack.followThrough
    if (t < 0 || t >= 1) return
    const g = this.front
    const { x, y, face } = this.player
    if (attack.heavy) {
      if (attack === v99Finisher) {
        const radius = 38 + t * (attack.reach - 38)
        const center = face === 1 ? 0 : Math.PI
        g.lineStyle(5, 0xffbc4e, 1 - t).beginPath().arc(x, y - 18, radius, center - .4, center + .4).strokePath()
        g.lineStyle(2, 0xfff6c0, 1 - t).beginPath().arc(x, y - 18, radius + 2, center - .35, center + .35).strokePath()
      }
      g.lineStyle(2, 0xffd293, (1 - t) * .67).strokeEllipse(x + face * 34, y, 20 + 35 * t, 7 + 8 * t)
      return
    }
    const rising = attack.pose === 'hero-tail-rise'
    const center = (face === 1 ? 0 : Math.PI) + face * (rising ? .16 - t * .94 : -.32 + t * .65)
    g.lineStyle(3, 0xa6ffe3, (1 - t) * .83).beginPath().arc(x + face * 19, y - (rising ? 27 : 15), 40, center - .56, center + .56).strokePath()
  }

  private burst(x: number, y: number, color: number, count: number, speed: number) {
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * Math.PI * 2
      const motion = (.22 + Math.random() * .78) * speed
      const lifetime = .17 + Math.random() * .29
      this.sparks.push({ x, y, vx: Math.cos(angle) * motion, vy: Math.sin(angle) * motion - 13, ttl: lifetime, lifetime, size: 1 + index % 3, color })
    }
  }

  private pause() {
    this.paused = true
    this.tweens.pauseAll()
    sound.pause(true)
    ui.openDialog({
      title: tr('游戏已暂停', 'Game Paused'), settings: true, primary: tr('继续游戏', 'Resume'), secondary: tr('返回标题', 'Back to Title'),
      accept: () => this.resume(), cancel: () => this.scene.start('title'),
    })
  }

  private resume() {
    this.paused = false
    this.attackBuffer = 0
    this.bubbleQueued = false
    this.bufferedTurn = undefined
    this.tweens.resumeAll()
    keys.reset()
    sound.pause(false)
    ui.closeDialog()
  }

  private fail() {
    sound.pause(true)
    ui.openDialog({
      title: tr('大鱼倒下了', 'Big Fish Is Down'), description: tr('从当前遭遇的检查点重试。', 'Try again from this encounter’s checkpoint.'),
      primary: tr('重试本遭遇', 'Retry Encounter'), secondary: tr('返回标题', 'Back to Title'),
      accept: () => this.scene.restart({}), cancel: () => this.scene.start('title'),
    })
  }
}
