import Phaser from 'phaser'
import { tr } from './localization'
import { whaleWorld } from './story-script'
import { build, WorldEditor } from './world-editor'

const mix = Phaser.Math.Linear
const phase = (t: number, a: number, b: number) => Phaser.Math.Clamp((t - a) / (b - a), 0, 1)
const smooth = (t: number, a: number, b: number) => Phaser.Math.Easing.Sine.InOut(phase(t, a, b))
const cyan = 0x63faff
const pink = 0xff56ca
const colors = [0xffb438, cyan, pink]
const names = [tr('开罗', 'CAIRO'), tr('内罗毕', 'NAIROBI'), tr('上海', 'SHANGHAI'), tr('圣保罗', 'SÃO PAULO')]
const curve = (s: number) => 19 * Math.sin(s / 34) - 5 * Math.sin(s / 17)
const grade = (s: number) => 2.3 * Math.sin(s / 30)
type Section = { x: number; y: number; scale: number }

/** The editor and the running game project the same course, in metres. */
export class SkyRace {
  private readonly root: Phaser.GameObjects.Container
  private readonly road: Phaser.GameObjects.Graphics
  private readonly bikes: Phaser.GameObjects.Image[]
  private readonly tags: Phaser.GameObjects.Text[]
  private readonly chat: Phaser.GameObjects.Text[]
  private readonly editor: WorldEditor
  private readonly dash: Phaser.GameObjects.Text
  private readonly background: Phaser.GameObjects.Graphics
  private readonly fx: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene) {
    this.background = scene.add.graphics().setVisible(false)
    this.background.fillStyle(0x041428).fillRect(0, 0, 640, 360).lineStyle(1, 0x388faf, .22)
    for (let i = 0; i < 640; i += 16) this.background.lineBetween(i, 0, i, 360).lineBetween(0, i, 640, i)
    this.road = scene.add.graphics()
    this.fx = scene.add.graphics()
    const sheet = scene.textures.get('sky-riders')
    const size = sheet.getSourceImage().height
    for (let i = 0; i < 3; i++) {
      if (!sheet.has('bike' + i)) sheet.add('bike' + i, 0, i * size, 0, size, size)
    }
    this.bikes = Array.from({ length: 8 }, (_, i) =>
      scene.add.image(0, 0, 'sky-riders', 'bike' + (i % 3)).setOrigin(.5, .91))
    this.tags = names.map(name => scene.add.text(0, 0, name, {
      fontFamily: 'Consolas, Microsoft YaHei, sans-serif', fontSize: '10px', fontStyle: 'bold',
      resolution: 2, color: '#eaffff', backgroundColor: '#081631de', padding: { x: 5, y: 2 },
    }).setOrigin(.5, 1))
    this.chat = [tr('我看见你们啦！', 'I can see you!'), tr('一起去追鲸！', 'Race you to the whale!')].map(line =>
      scene.add.text(0, 0, line, {
        fontFamily: 'Consolas, Microsoft YaHei, sans-serif', fontSize: '12px', fontStyle: 'bold',
        resolution: 2, color: '#081631', padding: { x: 6, y: 3 },
      }).setOrigin(.5, 1))
    this.dash = scene.add.text(320, 0, '', {
      fontFamily: 'Consolas, Microsoft YaHei, sans-serif', fontSize: '13px', fontStyle: 'bold',
      resolution: 2, color: '#87fff4',
    }).setOrigin(.5)
    this.root = scene.add.container(0, 0, [this.road, ...this.bikes, this.fx, ...this.tags, ...this.chat, this.dash]).setVisible(false)
    this.editor = new WorldEditor(scene)
  }

  hide() {
    this.root.setVisible(false)
    this.background.setVisible(false)
    this.editor.hide()
  }

  drawEditor(t: number) {
    this.editor.draw(t)
    this.root.setVisible(true).setScale(.56).setPosition(280, 147)
    this.drawCourse(t)
  }

  draw(t: number, plate: Phaser.GameObjects.Image) {
    this.root.setVisible(true).setScale(1).setPosition(0, 0)
    this.drawCourse(t, plate)
  }

  private drawCourse(t: number, plate?: Phaser.GameObjects.Image) {
    const editing = !plate
    const g = this.road.clear()
    this.fx.clear()
    this.dash.setVisible(false)
    const ride = editing ? 0 : Math.max(0, t - whaleWorld.launch)
    const descend = editing ? .45 * smooth(t, build.road, whaleWorld.editor) : .45 + .55 * smooth(t, 0, 1.65)
    const light = editing ? 0 : smooth(t, .45, 1.75)
    const speed = 1 - Math.exp(-ride * 2)
    const pos = 64 * (ride - speed / 2)
    const slope = (curve(pos + 19) - curve(pos)) / 19
    const camera = curve(pos) + 1.7 * Math.sin(ride * 1.82) * speed
    const height = mix(53, 4.7, descend) - .9 * speed
    const pitch = mix(.97, .065, descend) + .018 * Math.sin(ride * 2.5) * speed
    const sin = Math.sin(pitch), cos = Math.cos(pitch)
    const project = (z: number): Section => {
      const h = height + grade(pos) - grade(pos + z)
      const scale = 298 / (cos * z + sin * h)
      return {
        scale, x: 320 + (curve(pos + z) - camera - slope * z) * scale,
        y: 180 + (cos * h - sin * z) * scale,
      }
    }
    plate?.setDisplaySize(676, 380).setPosition(320 - 18 * slope, 187 + 2.5 * Math.sin(t * .8))
    this.background.setVisible(light < 1).setAlpha(1 - light)
    if (light < 1) {
      // Towers rise from the layout before the skyline comes into view.
      for (let i = 0; i < 36; i++) {
        const z = 21 + (i * 19) % 107
        const p = project(z)
        const side = i % 2 ? 1 : -1
        const x = p.x + side * (16 + i * 31 % 54) * p.scale
        const y = p.y + p.scale * 14
        const w = p.scale * (3 + i % 6)
        const rise = editing ? smooth(t - i * .024, build.city, build.city + .66) : 1
        const h = p.scale * (15 + i * 7 % 18) * rise
        if (!h) continue
        g.lineStyle(1, cyan, .36 * (1 - light)).strokeRect(x, y - h, w, h)
          .lineBetween(x, y - h, x + w * .5, y - h - w * .22)
          .lineBetween(x + w * .5, y - h - w * .22, x + w * 1.5, y - h - w * .22)
          .lineBetween(x + w * 1.5, y - h - w * .22, x + w, y - h)
          .lineBetween(x + w * 1.5, y - h - w * .22, x + w * 1.5, y - w * .22)
      }
    }

    // Grow the spline from its control points, then sweep the road surface towards the lens.
    const distance = editing ? 190 * smooth(t, build.road, build.rider) : 190
    const first = Math.floor(pos / 3) + 1
    let far = project(first * 3 + 189 - pos)
    for (let j = 62; j >= 0; j--) {
      const id = first + j
      const z = id * 3 - pos
      if (z < 2 && descend > .95) break
      const near = project(z)
      const solid = editing ? 0 : smooth(t + Math.min(z, 100) * .009, 1, 1.66)
      if (z <= distance) this.segment(near, far, id, solid)
      far = near
    }

    const fleet = [
      { lane: -4, z: 11 + 8 * smooth(ride, 0, 1.3) - 18 * smooth(ride, 1.6, 3.6) },
      { lane: 0, z: 15 + 6 * Math.sin(ride * 1.8) + 17 * smooth(ride, 1, 2) - 39 * smooth(ride, 4.9, 6.6) },
      { lane: 4, z: 12 + 10 * smooth(ride, 0, 1.7) - 21 * smooth(ride, 2.8, 4.8) },
      { lane: -2.7, z: 28 + 6 * Math.sin(ride * 1.2) - 17 * smooth(ride, 5, 8) },
      { lane: 3.2, z: 36 - 23 * smooth(ride, 4, 8) },
      { lane: -4.4, z: 45 - 8 * ride / 3 },
      { lane: 1, z: 57 - 3 * ride },
      { lane: -1, z: 72 - 4 * ride },
    ]
    for (const tag of this.tags) tag.setVisible(false)
    for (const bubble of this.chat) bubble.setVisible(false)
    for (const [i, { lane, z }] of fleet.entries()) {
      const bike = this.bikes[i]!
      const spawn = editing ? (i === 1 ? build.rider : whaleWorld.editor) : (i === 1 ? -.3 : 1.72 + i * .16)
      const alpha = z < 1.65 ? 0 : smooth(t, spawn, spawn + .28)
      bike.setVisible(alpha > 0)
      if (!alpha) continue
      const test = editing && i === 1 ? 21 * Math.sin(Math.PI * phase(t, build.rider, whaleWorld.editor)) : 0
      const p = project(z + test)
      const pass = i === 1 ? 3.2 * smooth(ride, 4.8, 6) : 0
      const x = p.x + (lane + pass + speed * Math.sin(ride * 2 + i) * .69) * p.scale
      const y = p.y - (.45 + .07 * Math.sin(6 * t + i)) * p.scale
      const w = p.scale * 2.65
      const lean = speed * (.15 * Math.cos(ride * 2 + i) + .15 * Math.sin((pos + z) / 34))
      g.fillStyle(0x04071d, .64 * alpha).fillEllipse(x, p.y, w, w * .17)
      const color = colors[i % 3]!
      const length = w * (.22 + speed * (1.2 + .1 * Math.sin(35 * t + i)))
      g.fillStyle(color, .38 * alpha).fillTriangle(x - w * .14, y, x + w * .14, y, x + lean * length, y + length)
        .fillStyle(0xffffff, .8 * alpha).fillTriangle(x - w * .06, y, x + w * .06, y, x + lean * length / 2, y + length / 2)
      bike.setPosition(x, y).setDisplaySize(w, w).setRotation(lean).setAlpha(alpha).setDepth(-z)
      if (!editing && i < 4 && t >= 1.72 && ride < .65) {
        const lift = i === 3 ? 24 : 0
        const tag = this.tags[i]!.setPosition(x, y - w - 5 - lift).setAlpha(alpha * (1 - speed)).setVisible(true)
        if (lift) g.lineStyle(1, color, alpha * (1 - speed)).lineBetween(x, y - w - 3, x, y - w - lift)
        if (i === 0 || i === 2) {
          const bubble = this.chat[i / 2]!
          const reveal = smooth(t - i * .4, 2.08, 2.28)
          const opacity = reveal * (1 - smooth(ride, 0, .3))
          const bottom = tag.y - tag.height - 7 + 6 * (1 - reveal)
          bubble.setVisible(opacity > 0).setAlpha(opacity).setPosition(x, bottom)
          this.fx.fillStyle(i === 0 ? 0xffdf98 : 0xffbbe4, opacity)
            .fillRoundedRect(x - bubble.width / 2, bottom - bubble.height, bubble.width, bubble.height, 4)
            .fillTriangle(x - 4, bottom, x + 4, bottom, x, bottom + 4)
        }
      }
    }
    this.road.setDepth(-100)
    this.root.sort('depth')
    if (editing) return
    if (ride > 0) {
      for (let i = 0; i < 54; i++) {
        const a = i * 2.4
        const f = (i * .317 + pos * .029) % 1
        const d = .68 + .57 * f * f
        const end = d + .18 * speed * f
        const x = Math.cos(a) * 358, y = Math.sin(a) * 218
        this.fx.lineStyle(1, i % 2 ? cyan : 0xffc5e7, speed * f * .68)
          .lineBetween(320 + d * x, 165 + d * y, 320 + end * x, 165 + end * y)
      }
    }
    this.fx.fillStyle(0xcefaff, .46 * Math.exp(-(((t - 1.55) / .14) ** 2))).fillRect(0, 0, 640, 360)
    this.cockpit(t, speed, slope)
    const fade = smooth(t, whaleWorld.race - .52, whaleWorld.race)
    this.fx.fillStyle(0x060e20, fade).fillRect(0, 0, 640, 360)
    this.dash.setAlpha(1 - fade)
  }

  private cockpit(t: number, speed: number, slope: number) {
    const g = this.fx
    // The two eyepieces open onto one continuous view as tracking locks.
    const open = smooth(t, 0, .82)
    const focus = smooth(t, .72, 1.96)
    if (focus < 1) {
      for (const sign of [-1, 1]) {
        const edge = Array.from({ length: 81 }, (_, i) => {
          const x = i * 8
          const d = (x % 320 - 160) / 164
          const radius = open * (166 * Math.sqrt(1 - d * d) + focus * 156)
          return { x, y: 180 + sign * radius }
        })
        g.fillStyle(0x030816).fillPoints([...edge, { x: 640, y: 180 + sign * 400 }, { x: 0, y: 180 + sign * 400 }], true)
        g.lineStyle(2, cyan, .6 * open).strokePoints(edge)
      }
    }
    const lift = smooth(t, 1.1, 2.1)
    if (!lift) return
    const turn = speed * slope
    const cx = 320 + Math.round(turn * 16)
    const cy = Math.round(330 + 96 * (1 - lift) + speed * 8 + 2 * Math.sin(6 * t))
    // Mirrored handlebars, armoured gloves and the teal cuffs from the studio.
    for (const side of [-1, 1]) {
      const bank = Math.round(side * 12 * turn)
      const shape = (color: number, points: [number, number][]) => {
        g.fillStyle(color).fillPoints(points.map(([x, y]) => ({
          x: cx + side * x, y: cy + y + Math.round(bank * x / 180),
        })), true)
      }
      shape(0x080b23, [[0,-16],[64,-16],[84,0],[130,-22],[215,-22],[215,2],[140,2],[80,37],[0,42]])
      shape(0x51639a, [[75,8],[135,-18],[205,-18],[205,-11],[140,-11],[80,19]])
      shape(cyan, [[78,9],[135,-16],[135,-13],[78,12]])
      shape(0x0b142e, [[142,-14],[155,-31],[194,-31],[219,-12],[274,62],[169,62]])
      shape(0x23446a, [[147,-12],[158,-26],[190,-26],[210,-8],[183,13],[159,3]])
      shape(0x447a9c, [[150,-13],[158,-26],[190,-26],[197,-19],[162,-19]])
      for (let i = 0; i < 4; i++) {
        const x = 160 + i * 8
        shape(cyan, [[x,-26],[x+5,-26],[x+2,-20],[x-3,-20]])
      }
      shape(0x086474, [[171,20],[214,-10],[271,60],[185,60]])
      shape(0x00b5bf, [[207,3],[215,-5],[253,39],[235,39]])
      shape(cyan, [[170,19],[213,-11],[216,-8],[172,23]])
      shape(0x253561, [[0,-12],[60,-12],[75,0],[56,26],[0,26]])
      shape(0x09182f, [[0,-9],[57,-9],[68,0],[52,21],[0,21]])
      shape(cyan, [[0,-13],[60,-13],[63,-10],[0,-10]])
      for (let i = 0; i < 6; i++) {
        const x = 6 + i * 8
        shape(i < 6 * speed ? cyan : 0x355873, [[x,12],[x+6,12],[x+4,16],[x-2,16]])
      }
    }
    this.dash.setVisible(true).setPosition(cx, cy + 1)
      .setText(speed > 0 ? Math.round(speed * 230.4) + ' km/h' : tr('VR · 已接入', 'VR ONLINE'))
  }

  private segment(a: Section, b: Section, id: number, solid: number) {
    const g = this.road
    const strip = (lo: number, hi: number, color: number, alpha = 1) => {
      const l = a.x + lo * a.scale, r = a.x + hi * a.scale
      const u = b.x + lo * b.scale, v = b.x + hi * b.scale
      g.fillStyle(color, alpha).fillTriangle(l, a.y, r, a.y, u, b.y).fillTriangle(u, b.y, v, b.y, r, a.y)
    }
    strip(-7, 7, id % 2 ? 0x151839 : 0x171b40, solid)
    if (solid < 1) {
      g.lineStyle(1, cyan, .54 * (1 - solid)).lineBetween(a.x - 7 * a.scale, a.y, a.x + 7 * a.scale, a.y)
      if (id % 5 === 0) g.fillStyle(cyan, 1 - solid).fillRect(a.x - 2, a.y - 2, 4, 4)
    }
    for (const side of [-1, 1]) {
      const color = side < 0 || !solid ? cyan : pink
      strip(side * 4.7, side * 6.4, color, .07 * solid)
      strip(side * 5.3, side * 6.4, color, .09 * solid)
      strip(side * 6.2, side * 7, color, .24)
      strip(side * 6.7, side * 7, color)
      strip(side * 5.94, side * 6, 0xd0faff)
      if (id % 3 === 0 || !solid) strip(side * 2.2, side * 2.29, 0x9ecaff, .72)
      if (id % 18 < 3) {
        const mid = mix(a.y, b.y, .52)
        const tip = mix(a.x, b.x, .52)
        g.lineStyle(Math.max(1, a.scale * .17), cyan, solid * .78)
          .lineBetween(a.x + side * a.scale * 1.5, a.y, tip, mid)
      }
      if (id % 6 === 0) {
        const x = a.x + side * 7 * a.scale
        const top = a.y - a.scale * (id % 18 ? 1.6 : 6)
        g.lineStyle(Math.max(1, a.scale * .19), color).lineBetween(x, a.y, x, top)
        if (id % 18 === 0) {
          const end = x - side * a.scale * 2
          g.lineBetween(x, top, end, top - a.scale * 2)
            .lineBetween(end, top - a.scale * 2, a.x, top - a.scale * 2)
        }
      }
    }
  }
}
