import Phaser from 'phaser'

export const arenaFloor = { min: 241, max: 324 }
export const danger = 0xff766d
export const impactDuration = .14
export type ComboMove = 'leap' | 'rake' | 'pulse' | 'cross' | 'hunt' | 'grid' | 'reverseGrid'
type ZoneMove = 'blast' | 'slash' | 'split' | 'column' | 'prism' | 'gate' | 'stomp' | ComboMove
export type Move = 'shot' | 'fan' | 'triple' | 'charge' | ZoneMove
export type Zone = Phaser.Geom.Rectangle | Phaser.Geom.Ellipse | Phaser.Geom.Polygon
const { Rectangle, Ellipse, Polygon } = Phaser.Geom

export function attackLanes(move: Move, lane: number) {
  if (move !== 'triple' && move !== 'split') return [lane]
  // Keep the aimed lane and spread the others toward open floor, leaving two dodge gaps.
  const { min, max } = arenaFloor
  const third = (max - min) / 3
  if (lane < min + third) return [lane, (lane + max) / 2, max]
  if (lane > max - third) return [lane, (lane + min) / 2, min]
  const gap = Math.min(lane - min, max - lane)
  return [lane, lane - gap, lane + gap]
}

// Lock one set of shapes for the warning, hit test and impact flash.
export function attackZones(move: ZoneMove, x: number, y: number, bounds: { min: number; max: number }): Zone[] {
  const top = arenaFloor.min - 6, bottom = arenaFloor.max + 6
  const width = bounds.max - bounds.min
  switch (move) {
    case 'cross': return [
      new Rectangle(x - 28, top, 56, bottom - top),
      new Rectangle(bounds.min, y - 15, width, 30),
    ]
    case 'hunt': return [new Ellipse(x, y, 88, 46)]
    case 'grid':
    case 'reverseGrid': {
      // Half cells at both walls keep the nearest gap within one half-step everywhere.
      const cell = width / 10
      const zones: Zone[] = []
      for (let i = move === 'grid' ? 0 : 1; i <= 10; i += 2) {
        const left = bounds.min + Math.max(0, i - .5) * cell
        const right = bounds.min + Math.min(10, i + .5) * cell
        zones.push(new Rectangle(left, top, right - left, bottom - top))
      }
      return zones
    }
    case 'column': return [new Rectangle(x - 24, top, 48, bottom - top)]
    case 'slash':
    case 'rake':
    case 'prism': {
      const slopes = move === 'prism' ? [-2, 2] : [1.5]
      const offsets = move === 'rake' ? [-82, 0, 82] : [0]
      return slopes.flatMap(slope => offsets.map(offset => {
        const a = x + offset + (top - y) * slope, b = x + offset + (bottom - y) * slope
        return new Polygon([a - 17, top, a + 17, top, b + 17, bottom, b - 17, bottom])
      }))
    }
    case 'gate': {
      // Leave a reachable corridor on the side with more room to dodge.
      const gap = Phaser.Math.Clamp(y + (y < (top + bottom) / 2 ? 30 : -30), top + 23, bottom - 23)
      return [
        new Rectangle(bounds.min, top, width, gap - 16 - top),
        new Rectangle(bounds.min, gap + 16, width, bottom - gap - 16),
      ]
    }
    case 'stomp': return [new Ellipse(x, y, 180, 64)]
    case 'leap': return [new Ellipse(x, y, 106, 52)]
    case 'blast': return [new Ellipse(x, y, 92, 48)]
    case 'pulse':
    case 'split': {
      const radius = move === 'split' ? 10 : 13
      return attackLanes(move, y).map(lane => new Rectangle(bounds.min, lane - radius, width, radius * 2))
    }
  }
}

export function drawZones(g: Phaser.GameObjects.Graphics, zones: Zone[], timer: number, impact: boolean) {
  const flash = timer < .2
  const color = impact ? 0xfff0c2 : flash ? 0xffc198 : danger
  const alpha = impact ? timer / impactDuration : .92
  for (const zone of zones) {
    g.fillStyle(impact ? color : danger, impact ? alpha * .8 : flash ? .47 : .29)
    g.lineStyle(1.5, color, alpha)
    if (zone instanceof Polygon) {
      g.fillPoints(zone.points, true).strokePoints(zone.points, true)
      const [a, b, c, d] = zone.points
      g.lineStyle(1, 0xffd2b5, alpha).lineBetween((a!.x + b!.x) / 2, a!.y, (c!.x + d!.x) / 2, c!.y)
    } else if (zone instanceof Ellipse) {
      const { x, y, width, height } = zone
      g.fillEllipseShape(zone).strokeEllipseShape(zone)
      if (!impact) {
        const scale = Math.min(1, timer)
        g.lineStyle(1, 0xffdfb1, .84).strokeEllipse(x, y, width * scale, height * scale)
        g.lineBetween(x - 7, y, x + 7, y).lineBetween(x, y - 5, x, y + 5)
      }
    } else {
      g.fillRectShape(zone).strokeRectShape(zone)
      const { left, right, top, bottom } = zone
      g.lineStyle(1, 0xffdfb1, alpha)
      if (zone.width < zone.height) {
        for (let y = top + 8; y < bottom; y += 14) {
          g.lineBetween(left, y, left + 7, y).lineBetween(right, y, right - 7, y)
        }
      } else {
        for (let x = left + 12; x < right; x += 24) {
          g.lineBetween(x, top, x, top + 4).lineBetween(x, bottom, x, bottom - 4)
        }
      }
    }
  }
}
