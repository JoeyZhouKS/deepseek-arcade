import Phaser from 'phaser'
import { tr } from './localization'
import { cairo, radio, rooftops, score, screening, word, type CommunityMotion } from './story-script'

type Image = Phaser.GameObjects.Image
type Label = (slot: number, x: number, y: number, text: string, size?: number, color?: string) => Phaser.GameObjects.Text
type Pose = (frame: string, x: number, y: number, scale?: number) => Image
const phase = (elapsed: number, length: number) => Phaser.Math.Clamp(elapsed / length, 0, 1)
const ease = Phaser.Math.Easing.Sine.InOut
const mix = Phaser.Math.Linear
const ink = 0x151932
const gold = 0xffce57
const mint = 0x82ffcf
const cream = 0xfff6da
const colors = [gold, mint, 0xff7378, 0x9edcff, cream]
// Rows in release-crowd.png. Each row has crouch, push-off, jump, wave and raised fists.
export const fans = [
  { x: 46, scale: 1.75, delay: .23 }, { x: 132, scale: 2, delay: .13 }, { x: 215, scale: 1.7, delay: .04 },
  { x: 425, scale: 1.9, delay: 0 }, { x: 508, scale: 2, delay: .16 }, { x: 594, scale: 1.75, delay: .27 },
]
function jump(t: number) {
  const p = phase(t, .51)
  return 4 * p * (1 - p)
}
const roofs = [
  { x: 74, y: 207 }, { x: 234, y: 174 }, { x: 394, y: 198 }, { x: 554, y: 162 },
]
// Three different framings of the watercolor on the children's workstation.
const watercolorCuts = [
  { x: 509, y: 153, width: 80, height: 45, pan: 2 },
  { x: 525, y: 157, width: 48, height: 27, pan: 6 },
  { x: 523, y: 156, width: 64, height: 36, pan: -9 },
]

/** Uses StoryScene's layers and shot clock, including pause and the final held frame. */
export class CommunityScenes {
  constructor(
    private readonly plate: Image,
    private readonly g: Phaser.GameObjects.Graphics,
    private readonly label: Label,
    private readonly pose: Pose,
    private readonly projection?: Image,
  ) {}

  draw(motion: CommunityMotion, age: number) {
    switch (motion) {
      case 'word-game': this.wordGame(age); break
      case 'family': this.greeting(age); break
      case 'rooftops': this.level(age); break
      case 'score-fix': this.scoreboard(age); break
      case 'screening': this.cinema(age); break
      case 'radio': this.workshop(age); break
    }
  }

  private cut(texture: string, elapsed: number) {
    if (this.plate.texture.key !== texture) this.plate.setTexture(texture)
    const zoom = 1 + .044 * (1 - Phaser.Math.Easing.Cubic.Out(phase(elapsed, .65)))
    this.plate.setDisplaySize(640 * zoom, 360 * zoom)
  }

  celebrate({ image, shout }: { image: string; shout: string }, t: number, crowd: Image[]) {
    this.cut(image, t)
    this.g.fillStyle(ink, .32).fillRect(0, 0, 640, 360)
    this.burst(118, 86, t - .18, 87)
    this.burst(522, 78, t - .31, 84)
    this.burst(320, 128, t - .96, 128)
    this.confetti(t)
    this.confetti(t - .93)

    // First jump spreads out from the middle. The second brings everyone back together.
    fans.forEach(({ x, scale, delay }, i) => {
      const first = t - .12 - delay
      const second = t - 1.08 + delay * .4
      const beat = second < -.14 ? first : second
      const lift = jump(beat)
      const y = i % 2 ? 231 : 238
      const frame = beat < 0 || (beat >= .51 && beat < .6) ? 0
        : lift > .4 ? 2 : beat < .66 ? 1 : (i + Math.floor(beat * 5)) % 2 ? 3 : 4
      this.g.fillStyle(ink, .7).fillEllipse(x, y, 46 - 26 * lift, 7)
      crowd[i]!.setVisible(true).setFrame(i * 5 + frame).setScale(scale).setFlipX(x > 320)
        .setPosition(x, y - Math.round(lift * (i % 2 ? 48 : 37)))
    })
    const lift = jump(t - .1) + jump(t - 1.04)
    this.g.fillStyle(ink, .7).fillEllipse(320, 239, 76 - 35 * lift, 10)
    // The wind-up pose keeps the tail behind her, with the feet 2 pixels left of center.
    const airborne = lift > .1
    this.pose(airborne ? 'hero-swing' : 'hero', airborne ? 324 : 310, 239 - 56 * lift, 2)
    this.bubble(320, 34, shout, t, gold, 303, 18)
  }

  private spark(x: number, y: number, size: number, color = gold) {
    const r = Math.round(size)
    if (r < 1) return
    this.g.fillStyle(ink, .8).fillRect(x - 2, y - r - 1, 4, r * 2 + 2).fillRect(x - r - 1, y - 2, r * 2 + 2, 4)
      .fillStyle(color).fillRect(x - 1, y - r, 2, r * 2).fillRect(x - r, y - 1, r * 2, 2)
      .fillStyle(cream).fillRect(x - 1, y - 1, 2, 2)
  }

  private burst(x: number, y: number, elapsed: number, radius: number) {
    const t = phase(elapsed, .57)
    if (t === 0 || t === 1) return
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6
      const r = (1 - (1 - t) ** 2) * radius * (i % 2 ? .71 : 1)
      this.spark(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r + 19 * t * t), 6 * (1 - t), colors[i % colors.length])
    }
  }

  private confetti(elapsed: number) {
    for (let i = 0; i < 52; i++) {
      const t = elapsed - (i % 8) * .07
      if (t <= 0) continue
      const x = Math.round((i * 137) % 630 + 15 * Math.sin(5 * t + i))
      const y = Math.round(-6 + (96 + i % 6 * 15) * t + 26 * t * t)
      const flip = Math.cos(t * 12 + i)
      this.g.fillStyle(colors[i % colors.length]!, .95).fillRect(x, y, flip > 0 ? 5 : 2, flip > 0 ? 2 : 5)
    }
  }

  private bubble(x: number, y: number, line: string, elapsed: number, color: number, tip: number, size = 15) {
    const bounce = Math.sin(Math.PI * phase(elapsed, .33))
    y -= Math.round(6 * bounce)
    const label = this.label(0, x, y, line, size, '#fff6da')
    const w = label.width + 24, h = label.height + 11
    const bottom = y + h / 2
    this.g.fillStyle(ink).fillRoundedRect(x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 6, 9)
      .lineStyle(2, color).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 7)
      .fillStyle(color).fillTriangle(x - 11, bottom - 1, x + 5, bottom - 1, tip, bottom + 14)
      .fillStyle(ink).fillTriangle(x - 10, bottom - 3, x + 4, bottom - 3, tip, bottom + 10)
  }

  private screen(x: number, y: number, w: number, h: number, color: number) {
    this.g.fillStyle(ink, .98).fillRoundedRect(x - 4, y - 4, w + 8, h + 10, 9)
      .lineStyle(2, color).strokeRoundedRect(x, y, w, h, 6)
      .fillStyle(color, .12).fillRect(x + 3, y + 3, w - 6, 24)
  }

  private wordGame(age: number) {
    if (age >= word.pass) {
      const t = age - word.pass
      this.bubble(490, 78, tr('我会！我会！', 'I know it!'), t, gold, 452)
      this.burst(293, 242, t, 52)
      this.spark(280, 222, 5 + 2 * Math.sin(8 * t))
      this.spark(316, 231, 4)
      return
    }
    const g = this.g
    const correct = age >= word.correct
    this.screen(452, 40, 165, 134, correct ? mint : gold)
    const ready = phase(age - .08, .62)
    this.label(0, 535, 55, ready < 1 ? tr('免费下到本机', 'Free download') : tr('V2 · 看图选词', 'V2 · Pick a word'), 12)
    if (ready < 1) {
      this.label(1, 535, 100, 'DeepSeek-V2', 17)
      g.fillStyle(0x354869).fillRect(471, 125, 128, 6).fillStyle(mint).fillRect(471, 125, Math.round(128 * ready), 6)
      return
    }
    const lift = Math.sin(phase(age - .7, .65) * Math.PI)
    const y = 105 - Math.round(lift * 10)
    g.fillStyle(0x405674).fillEllipse(535, 126, 36 - 13 * lift, 5)
      .fillStyle(0xdde9ed).fillCircle(535, y, 20).fillStyle(0xfffcef).fillCircle(533, y - 3, 16)
      .fillStyle(ink).fillPoints([{x: 527, y: y - 4}, {x: 534, y: y - 10}, {x: 542, y: y - 5},
        {x: 540, y: y + 4}, {x: 530, y: y + 4}], true)
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4 - 1.57
      const dx = Math.cos(a), dy = Math.sin(a)
      g.lineStyle(1, ink).lineBetween(535, y - 2, 535 + dx * 17, y + dy * 17)
        .fillStyle(ink).fillCircle(535 + dx * 19, y + dy * 19, 5)
    }
    for (const [i, name] of ['GATO', 'BOLA'].entries()) {
      const x = 497 + i * 75
      const active = i === 1 && age >= word.pick
      g.fillStyle(active ? 0x18644e : 0x354967).fillRoundedRect(x - 34, 135, 68, 30, 4)
      if (active) g.lineStyle(2, mint).strokeRoundedRect(x - 34, 135, 68, 30, 4)
      this.label(i + 1, x, 150, name, 16, active ? '#b5ffdb' : '#fff6da')
    }
    const move = ease(phase(age - .88, word.pick - .88))
    const x = Math.round(mix(501, 588, move))
    const cy = 157 - Math.round(22 * Math.sin(move * Math.PI))
    g.fillStyle(gold).fillTriangle(x, cy, x + 12, cy + 8, x + 4, cy + 13)
    if (correct) {
      g.lineStyle(4, mint).beginPath().moveTo(573, 100).lineTo(580, 107).lineTo(595, 89).strokePath()
      this.burst(572, 150, age - word.correct, 52)
    }
  }

  private greeting(age: number) {
    if (age < cairo.hello) {
      const progress = phase(age - .12, cairo.start - .12)
      this.screen(409, 46, 188, 54, gold)
      this.label(0, 503, 61, tr('V2 · 阿拉伯语版', 'V2 · Arabic edition'), 12)
      this.label(1, 503, 85, 'SAMI', 15, '#fff0bd')
      this.g.fillStyle(mint).fillRect(433, 99, 140 * progress, 2)
      this.burst(504, 213, age - cairo.start, 52)
    } else if (age < cairo.reply) {
      const t = age - cairo.hello
      this.bubble(507, 65, '\u2067أهلًا يا سامي!\u2069', t, gold, 516, 21)
      for (let i = 0; i < 3; i++) {
        const p = phase(t - .17 - i * .24, .67)
        if (p > 0 && p < 1) this.g.lineStyle(3, cream, 1 - p).beginPath()
          .arc(502, 207, 29 + p * 48, -2.1, -1.1).strokePath()
      }
    } else {
      const t = age - cairo.reply
      this.bubble(405, 61, tr('再来一次！', 'Again!'), t, mint, 385)
      this.burst(393, 112, t, 54)
      for (let i = 0; i < 4; i++) {
        const p = phase(t - i * .19, 1.12)
        if (p <= 0 || p >= 1) continue
        const x = Math.round(501 + 57 * p + 13 * Math.sin(p * 6 + i * 2))
        const y = Math.round(192 - p * 132)
        const size = Math.ceil(2.5 * Math.sin(Math.PI * p))
        this.g.fillStyle(i % 2 ? gold : 0xff667e)
          .fillRect(x - 3 * size, y, 2 * size, size).fillRect(x, y, 2 * size, size)
        for (let j = 0; j < 4; j++) this.g.fillRect(x + (j - 4) * size, y + (j + 1) * size, (7 - j * 2) * size, size)
      }
    }
  }

  // Draw the child's pencil guides first, then build the same rooftops under Big Fish.
  private roof(x: number, y: number, elapsed: number) {
    const g = this.g
    const p = Phaser.Math.Easing.Cubic.Out(phase(elapsed, .36))
    const top = Math.round(mix(364, y, p))
    if (p < 1) {
      g.lineStyle(2, cream, .82).beginPath().moveTo(x - 56, 255).lineTo(x - 56, y)
        .lineTo(x + 56, y).lineTo(x + 56, 255).strokePath()
    }
    if (p === 0) return
    g.fillStyle(0x241442).fillRect(x - 54, top, 108, 360 - top)
      .fillStyle(0x563067).fillRect(x - 51, top + 8, 75, 360 - top)
      .fillStyle(0x382051).fillRect(x + 24, top + 8, 27, 360 - top)
      .fillStyle(0x321642).fillRect(x - 59, top - 2, 118, 15)
      .fillStyle(0xee8364).fillRect(x - 57, top, 114, 7)
      .fillStyle(0xffda82).fillRect(x - 57, top, 114, 3)
    for (let i = 0; i < 5; i++) {
      g.fillStyle(0x9e455e).fillRect(x - 42 + i * 21, top + 3, 2, 4)
      for (let j = 0; j < 3; j++) {
        const wx = x - 44 + 19 * i, wy = top + 22 + j * 37
        g.fillStyle(0x22133d).fillRect(wx, wy, 13, 22).fillRect(wx + 3, wy - 3, 7, 3)
        if ((x + i + j * 7) % 3 === 0) continue
        g.fillStyle(0xffa453).fillRect(wx + 3, wy + 1, 7, 17)
          .fillStyle(0xffdf86).fillRect(wx + 3, wy + 1, 7, 7)
      }
    }
    this.burst(x, y, elapsed - .31, 39)
  }

  private level(age: number) {
    if (age >= rooftops.cheer) {
      const t = age - rooftops.cheer
      this.cut('family-cheer', t)
      this.burst(316, 92, t, 83)
      this.confetti(t)
      return
    }
    const g = this.g
    const { run, build, jump, finish } = rooftops
    const progress = phase((age - run) / jump, 3) * 3
    const built = phase(age - build, .9)
    g.fillStyle(ink, .42 * (1 - built)).fillRect(0, 0, 640, 360)
    for (const [i, roof] of roofs.entries()) {
      this.roof(roof.x, roof.y, age - build - .18 * i)
      if (i === 0) continue
      const last = roofs[i - 1]!
      const x = (last.x + roof.x) / 2, y = (last.y + roof.y) / 2 - 89
      const elapsed = age - run - jump * (i - .5)
      if (elapsed >= 0) {
        this.burst(x, y, elapsed, 48)
      } else if (built > .23 * i) {
        const width = 5 + Math.round(11 * Math.abs(Math.cos(age * 5 + i)))
        g.fillStyle(0x57224b).fillEllipse(x, y, width + 5, 25)
          .fillStyle(0xff8c35).fillEllipse(x, y, width + 2, 22)
          .fillStyle(0xffde50).fillEllipse(x, y - 1, width, 18)
          .fillStyle(cream).fillRect(x - 1, y - 6, 2, 10)
      }
    }
    if (age < run) {
      this.label(0, 536, 32, tr('V3 · 生成关卡', 'V3 · Building level'), 13)
      g.fillStyle(ink).fillRect(467, 46, 138, 5).fillStyle(mint).fillRect(467, 46, 138 * built, 5)
    } else {
      this.label(0, 558, 32, tr('金币', 'Coins') + '  ' + Math.round(progress) + '/3', 16, '#fff6bb')
      const flagY = 124 - 30 * ease(phase(age - finish, .28))
      g.fillStyle(ink).fillRect(599, 91, 6, 71).fillStyle(cream).fillRect(600, 91, 3, 71)
        .fillStyle(progress === 3 ? mint : 0xff6376).fillTriangle(601, flagY, 601, flagY + 23, 630, flagY + 10)
      this.spark(601, 90, 5)
      this.burst(590, 122, age - finish, 64)
    }
    if (age < build + .3) return
    const i = Math.min(2, Math.floor(progress))
    const a = roofs[i]!, b = roofs[i + 1]!, t = progress - i
    const lift = 4 * t * (1 - t)
    const x = mix(a.x, b.x, t) + 22 * phase(age - run - 3 * jump, .16)
    const y = mix(a.y, b.y, t) - 69 * lift
    if (lift < .35) g.fillStyle(ink, .52).fillEllipse(x, t < .5 ? a.y : b.y, 36 - lift * 32, 5)
    this.pose(lift > .08 ? 'hero-run' : 'hero', x, y, .76).setAngle(lift * (t - .5) * 55)
      .setAlpha(phase(age - build - .3, .16))
  }

  private scoreboard(age: number) {
    if (age >= score.cheer) {
      const t = age - score.cheer
      this.cut('school-cheer', t)
      this.confetti(t)
      return
    }
    const wrong = age >= score.wrong && age < score.fix
    const tied = age >= score.tied
    const color = wrong ? 0xff8a79 : mint
    this.screen(452, 40, 165, 133, color)
    const status = age < score.wrong ? tr('2P 答对了！', '2P got it!')
      : wrong ? tr('加错人了！', 'Wrong player!') : tied ? tr('平局！', 'Tie game!') : tr('R1 · 修正计分', 'R1 · Fixing score')
    this.label(0, 535, 55, status, 13, wrong ? '#ffab90' : '#d9ffe8')
    this.g.fillStyle(0x324664).fillRect(534, 78, 2, 80)
    this.label(1, 493, 90, '1P', 15, '#ffca72')
    this.label(2, 576, 90, '2P', 15, '#8adfff')
    this.label(3, 493, 133, wrong ? '2' : '1', 33, wrong ? '#ff8a79' : '#ffdd92')
    this.label(4, 576, 133, tied ? '1' : '0', 33, tied ? '#9affce' : '#a9ceea')
    if (age >= score.fix && !tied) {
      const p = ease(phase(age - score.fix, score.tied - score.fix))
      const x = mix(493, 576, p), y = 130 - 32 * Math.sin(Math.PI * p)
      const scale = Math.min(1, Math.sin(Math.PI * p) * 2)
      this.g.fillStyle(ink).fillCircle(x, y, 13 * scale).lineStyle(2, mint).strokeCircle(x, y, 13 * scale)
      this.label(5, x, y, '+1', 14, '#adffde').setAlpha(scale)
    }
    this.burst(576, 130, age - score.tied, 60)
  }

  private cinema(age: number) {
    const g = this.g
    if (age >= screening.cheer) {
      const t = age - screening.cheer
      this.cut('screening-cheer', t)
      // Projector light catches specks of dust above the audience.
      g.fillStyle(0xdaf8ff, .1 + .055 * Math.sin(t * 33)).fillTriangle(293, 66, 329, 0, 463, 0)
      for (let i = 0; i < 28; i++) {
        const distance = (t * .56 + i * .137) % 1
        const x = Math.round(293 + (51 + i % 8 * 15) * distance)
        const y = Math.round(66 - 66 * distance)
        g.fillStyle(cream, 1 - distance).fillRect(x, y, 2, 2)
      }
      this.spark(293, 66, 6 + 2 * Math.cos(17 * t), cream)
      return
    }
    // Light the three clips in order, then hit the physical play key.
    for (let i = 0; i < 3; i++) {
      const p = phase(age - .15 - .24 * i, .18)
      g.fillStyle(mint, .94).fillRect(504 + i * 28, 232 + i * 3, 25 * p, 2)
    }
    this.burst(474, 268, age - screening.play, 34)
    if (age < screening.show) return
    const playback = phase(age - screening.show, screening.cheer - screening.show)
    const x = Math.round(mix(505, 588, playback)), y = Math.round(mix(203, 211, playback))
    g.lineStyle(1, mint).lineBetween(505, 203, x, y).fillStyle(mint).fillRect(x - 1, y - 1, 2, 3)
    const cutTime = playback * watercolorCuts.length
    const index = Math.min(Math.floor(cutTime), watercolorCuts.length - 1)
    const cut = watercolorCuts[index]!
    const sourceX = cut.x + Math.round(cut.pan * (cutTime - index))
    const scale = 120 / cut.width
    this.projection!.setCrop(sourceX, cut.y, cut.width, cut.height).setScale(scale)
      .setPosition(85 - sourceX * scale, 50 - cut.y * scale)
      .setAlpha(.95 * phase(age - screening.show, .15)).setVisible(true)
    g.fillStyle(0xfff5da, .09 + .022 * Math.cos(age * 33)).fillTriangle(57, 135, 85, 51, 206, 118)
  }

  private workshop(age: number) {
    const g = this.g
    const dancing = age >= radio.dance
    if (dancing) this.cut('radio-cheer', age - radio.dance)
    else {
      const found = age >= radio.found
      this.screen(96, 79, 170, 47, found ? mint : gold)
      this.label(0, 181, 94, tr('V3.2 · 离线检索', 'V3.2 · Offline'), 12)
      const p = phase(age - .08, radio.found - .08)
      if (!found) {
        g.fillStyle(0x384061).fillRect(112, 112, 138, 4).fillStyle(gold).fillRect(112, 112, 138 * p, 4)
        g.fillStyle(0xcee2ca).fillPoints([{x:149,y:154},{x:232,y:156},{x:237,y:219},{x:153,y:224}], true)
      } else {
        this.label(1, 181, 115, tr('接线图 · 第 42 页', 'Diagram · p.42'), 11, '#adffda')
        const t = phase(age - radio.found, radio.music - radio.found)
        const path = [[168, 193], [168, 174], [216, 174], [217, 209], [171, 212], [171, 196]] as const
        for (let i = 0; i < path.length - 1; i++) {
          const step = phase(t * (path.length - 1) - i, 1)
          const [x, y] = path[i]!, [endX, endY] = path[i + 1]!
          if (step === 0) break
          const px = mix(x, endX, step), py = mix(y, endY, step)
          g.lineStyle(2, 0x10998d).lineBetween(x, y, px, py)
          if (step < 1) g.fillStyle(0xeb6727).fillCircle(px, py, 3)
        }
        this.burst(400, 256, age - radio.music, 48)
      }
    }
    if (age < radio.music) return
    const x = dancing ? 337 : 377, y = dancing ? 225 : 243
    const beat = (age - radio.music) / .17
    const glow = .45 + .3 * Math.cos(beat * Math.PI * 2)
    g.fillStyle(gold, glow).fillRect(x + 6, y + 8, 29, 6)
    for (let i = 0; i < 12; i++) {
      const p = phase(beat - i, 5)
      if (p === 0 || p === 1) continue
      const nx = Math.round(x + (i % 2 ? -1 : 1) * (17 + 54 * p) + 9 * Math.sin(p * 9))
      const ny = Math.round(y - 8 - 114 * p)
      for (const outline of [2, 0]) {
        g.fillStyle(outline ? ink : i % 2 ? mint : gold, 1 - p ** 3)
          .fillEllipse(nx, ny, 10 + 2 * outline, 7 + 2 * outline)
          .fillRect(nx + 2 - outline, ny - 16 - outline, 3 + 2 * outline, 16 + 2 * outline)
          .fillRect(nx + 3 - outline, ny - 16 - outline, 8 + 2 * outline, 4 + 2 * outline)
      }
    }
  }
}
