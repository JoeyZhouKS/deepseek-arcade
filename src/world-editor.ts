import Phaser from 'phaser'
import { tr } from './localization'

const cyan = 0x65ffff
const mint = '#77ffda'
const pink = '#ff93d9'
const white = '#e0f3ff'
const gold = '#ffd084'
const blue = '#84d6ff'

// The editor plays a short, scripted coding session. Completing each line cues its preview.
export const build = { whale: .85, city: 1.72, road: 2.6, rider: 3.5, share: 4.3, vr: 5.12 }
const lines = [
  { at: 0, parts: [['const ', pink], ['world = ', white], ['new ', pink], ['World()', blue]] },
  { at: build.whale, parts: [['world.', white], ['load(', blue], ['"whale.glb"', gold], [')', white]] },
  { at: build.city, parts: [['world.', white], ['buildCity()', blue]] },
  { at: build.road, parts: [['world.', white], ['addSkyTrack()', blue]] },
  { at: build.rider, parts: [['world.', white], ['spawn(', blue], ['"rider"', gold], [')', white]] },
  { at: build.share, parts: [['await ', pink], ['world.', white], ['publish()', blue]] },
  { at: build.vr, parts: [['await ', pink], ['world.', white], ['enterVR()', mint]] },
] as const

export class WorldEditor {
  private readonly root: Phaser.GameObjects.Container
  private readonly marker: Phaser.GameObjects.Graphics
  private readonly whale: Phaser.GameObjects.Image
  private readonly status: Phaser.GameObjects.Text
  private readonly rows: { at: number; y: number; tokens: { label: Phaser.GameObjects.Text; value: string }[] }[]

  constructor(scene: Phaser.Scene) {
    this.root = scene.add.container(0, 0).setVisible(false)
    const panel = scene.add.graphics()
    this.marker = scene.add.graphics()
    // Reuse the wireframe model on the studio monitor, down to the grid behind it.
    this.whale = scene.add.image(288, 42, 'whaleback-studio').setDisplayOrigin(502, 256).setScale(.56)
    this.root.add([this.whale, panel, this.marker])
    const label = (x: number, y: number, text: string, size: number, color: string) => {
      const obj = scene.add.text(x, y, text, {
        fontFamily: 'Consolas, Microsoft YaHei, monospace', fontSize: size + 'px',
        fontStyle: 'bold', resolution: 2, color,
      }).setOrigin(0, .5)
      this.root.add(obj)
      return obj
    }

    panel.fillStyle(0x071126).fillRect(0, 0, 278, 360)
      .fillStyle(0x102540).fillRect(0, 0, 640, 36).fillRect(0, 320, 640, 40)
      .fillStyle(0x295874).fillRect(277, 0, 1, 320).fillRect(0, 319, 640, 1)
      .fillStyle(cyan).fillRect(0, 34, 146, 2)
    label(16, 18, '</>', 17, mint)
    label(56, 18, 'world.ts', 16, white)
    label(296, 18, tr('鲸背世界', 'WHALEBACK'), 15, white)
    label(620, 18, tr('实时预览', 'LIVE PREVIEW'), 12, mint).setOrigin(1, .5)
    panel.fillStyle(0x102540).fillRect(288, 42, 78, 21)
    label(295, 52, 'whale.glb', 12, blue)
    label(16, 340, 'DeepSeek V99 Pro', 14, mint)
    this.status = label(295, 340, '', 14, mint)
    label(15, 60, '1', 12, '#7391b2')
    label(40, 60, tr('// 从草图搭建鲸城', '// Build the city'), 14, '#88afcb')
    label(15, 228, '7', 12, '#7391b2')
    label(40, 228, tr('// 联网，接入 VR 头显', '// Join in VR'), 14, '#88afcb')
    this.rows = lines.map(({ at, parts }, i) => {
      const y = 88 + i * 28 + (i >= 5 ? 28 : 0)
      label(15, y, String(i + (i >= 5 ? 3 : 2)), 12, '#7391b2')
      let x = 40
      const tokens = parts.map(([value, color]) => {
        const token = label(x, y, value, 16, color)
        x += token.width
        return { value, label: token }
      })
      return { at, y, tokens }
    })
  }

  hide() { this.root.setVisible(false) }

  draw(t: number) {
    this.root.setVisible(true)
    const g = this.marker.clear()
    const scan = Phaser.Math.Clamp((t - build.whale) / .72, 0, 1)
    this.whale.setVisible(scan > 0).setCrop(502, 256, Math.ceil(610 * scan), 252)
    if (scan > 0 && scan < 1) {
      const x = this.whale.x + 610 * this.whale.scaleX * scan
      g.fillStyle(cyan, .22).fillRect(x - 10, 42, 10, 141).fillStyle(cyan).fillRect(x, 42, 2, 141)
    }
    for (const [i, { at, y, tokens }] of this.rows.entries()) {
      const count = tokens.reduce((n, token) => n + token.value.length, 0)
      let left = i === 0 ? count : Math.floor(count * Phaser.Math.Clamp(1 + (t - at) / .66, 0, 1))
      let cursor = 40
      for (const { label, value } of tokens) {
        label.setText(value.slice(0, Math.max(0, left)))
        if (left > 0) cursor = label.x + label.width
        left -= value.length
      }
      if (t >= at - .66 && t < (this.rows[i + 1]?.at ?? Infinity) - .66) {
        g.fillStyle(cyan, .11).fillRect(0, y - 13, 277, 26).fillStyle(cyan).fillRect(0, y - 13, 3, 26)
        if (t < at || Math.floor(t * 5) % 2) g.fillRect(cursor + 2, y - 9, 2, 18)
      }
    }
    this.status.setText(t >= build.vr ? tr('> VR 头显已连接', '> VR headset connected')
      : t >= build.share ? tr('> 世界已发布', '> World online')
      : t >= build.rider ? tr('> 车手已生成', '> Rider spawned')
      : t >= build.road ? tr('> 铺设云端赛道', '> Building sky track')
      : t >= build.city ? tr('> 生成城市', '> Building city')
      : tr('> 载入飞鲸模型', '> Loading whale.glb'))
  }
}
