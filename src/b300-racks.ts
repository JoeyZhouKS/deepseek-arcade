import Phaser from 'phaser'

export const rackTexture = 'b300-rack'
// Each sprite represents eight racks on a deck, with room for the status display in the middle.
const rackRows = [
  { perSide: 15, edge: 13, spacing: 11.9, width: 10, floor: 96, arrival: .24 },
  { perSide: 15, edge: 14, spacing: 12.5, width: 11, floor: 119, arrival: .70 },
  { perSide: 14, edge: 18, spacing: 17.5, width: 16, floor: 150, arrival: 1.16 },
  { perSide: 6, edge: 31, spacing: 45, width: 34, floor: 217, arrival: 1.62 },
] as const
const racksPerGroup = 8
export const rackCount = rackRows.reduce((total, row) => total + 2 * row.perSide * racksPerGroup, 0)
const green = 0x91f89c
const blue = 0x91eaff
const rollDuration = 1.62
const dock = rackRows[rackRows.length - 1]!.arrival + rollDuration
const firstOnline = dock + .18
const rowDelay = .58
const groupDelay = .024
const rackDelay = .024
const allOnline = Math.max(...rackRows.map((row, index) =>
  firstOnline + index * rowDelay + (row.perSide - 1) * groupDelay + (racksPerGroup - 1) * rackDelay,
))

export const rackTiming = { dock, firstOnline, rowDelay, allOnline, duration: allOnline + .49 } as const

export class B300Racks {
  private readonly rows: { layout: typeof rackRows[number]; racks: Phaser.GameObjects.Image[] }[]
  private readonly decks: Phaser.GameObjects.Graphics
  private readonly lights: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene) {
    this.decks = scene.add.graphics().setVisible(false)
    this.rows = rackRows.map(layout => ({
      layout,
      racks: Array.from({ length: 2 * layout.perSide }, () => {
        const rack = scene.add.image(0, 0, rackTexture).setOrigin(.5, 1).setVisible(false)
        return rack.setScale(layout.width / rack.width)
      }),
    }))
    this.lights = scene.add.graphics().setVisible(false)
  }

  hide() {
    for (const { racks } of this.rows) for (const rack of racks) rack.setVisible(false)
    this.decks.setVisible(false)
    this.lights.setVisible(false)
  }

  draw(age: number, booting = false, feed = 0) {
    this.decks.clear().setVisible(true)
    this.lights.clear().setVisible(true)
    let docked = 0
    let online = 0
    for (const [rowIndex, { layout, racks }] of this.rows.entries()) {
      const { perSide, edge, spacing, width, floor, arrival } = layout
      const rolling = booting ? Phaser.Math.Easing.Sine.InOut(Phaser.Math.Clamp((age - arrival) / rollDuration, 0, 1)) : 1
      if (!booting || age >= arrival + rollDuration) docked += racks.length * racksPerGroup
      const deck = Math.ceil(edge + (perSide - 1) * spacing + width / 2 + 5)
      this.decks.fillStyle(0x0b1d2e).fillRect(0, floor - 1, deck, 6).fillRect(640 - deck, floor - 1, deck, 6)
      this.decks.lineStyle(1, 0x4a727a, .8).lineBetween(0, floor + 3, deck, floor + 3)
        .lineBetween(640 - deck, floor + 3, 640, floor + 3)

      for (const [index, rack] of racks.entries()) {
        const left = index < perSide
        const slot = index % perSide
        const offset = edge + slot * spacing - (1 - rolling) * (deck + 4)
        const x = Math.round(left ? offset : 640 - offset)
        rack.setPosition(x, floor).setVisible(x > -width && x < 640 + width)

        const groupOnline = firstOnline + rowIndex * rowDelay + (perSide - 1 - slot) * groupDelay
        const pulse = .73 + .27 * Math.sin(age * 7 + slot * .8 + rowIndex) ** 2
        const dotWidth = Math.max(1, Math.round(width * .075))
        this.lights.fillStyle(green, pulse)
        let live = 0
        for (; live < racksPerGroup; live++) {
          if (booting && age < groupOnline + live * rackDelay) break
          const y = Math.round(floor - rack.displayHeight * (.819 - live * .09))
          this.lights.fillRect(Math.round(x - width * .14), y, dotWidth, 1)
        }
        online += live
        if (live === racksPerGroup) this.lights.fillRect(x - dotWidth, Math.round(floor - rack.displayHeight * .91), 2 * dotWidth, 1)
        if (feed > 0) {
          this.lights.lineStyle(1, left ? blue : green, .68 * feed)
            .lineBetween(x, floor - 1, x, floor + 3)
        }
      }
      if (feed > 0) {
        const pulseX = deck * ((age * 1.04 + rowIndex * .13) % 1)
        this.lights.lineStyle(1, blue, .62 * feed).lineBetween(0, floor + 3, deck, floor + 3)
        this.lights.lineStyle(1, green, .62 * feed).lineBetween(640 - deck, floor + 3, 640, floor + 3)
        this.lights.fillStyle(0xe4fff2, .88 * feed).fillRect(pulseX - 4, floor + 2, 8, 2)
          .fillRect(636 - pulseX, floor + 2, 8, 2)
      }
    }
    return { docked, online }
  }
}
