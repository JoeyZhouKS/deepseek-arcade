import type Phaser from 'phaser'
import { imagePath } from './image-path'

export const heroArt = {
  textures: {
    hero: imagePath('fishgirl'),
    'hero-fall': imagePath('fishgirl-fall'),
    'hero-run': imagePath('fishgirl-run'),
    'hero-swing': imagePath('fishgirl-swing'),
    'hero-tail-cross': imagePath('fishgirl-tail-cross'),
    'hero-tail-hit': imagePath('fishgirl-tail-hit'),
    'hero-tail-rise': imagePath('fishgirl-tail-rise'),
    'hero-belly': imagePath('fishgirl-belly'),
    'hero-inhale': imagePath('fishgirl-inhale'),
  },
  portrait: imagePath('fishgirl-portrait'),
  footOrigin: .93,
  mouthX: 17,
  mouthHeight: 34,
} as const

const steps = [
  [-7, 0, 8, 0], [-8, 3, 5, 0], [-3, 5, 1, 0], [3, 4, -3, 0],
  [8, 0, -7, 0], [5, 0, -8, 3], [1, 0, -3, 5], [-3, 0, 3, 4],
] as const

export const heroWalkFrames = steps.map((_, index) => `hero-walk-${index}`)

export function buildHeroWalk(textures: Phaser.Textures.TextureManager) {
  // Sample the high-resolution poses once at the same pixel density as the walk cycle.
  const fall = textures.get('hero-fall').getSourceImage() as HTMLImageElement
  for (const [key, left, top, width, height] of [
    ['hero-recoil', 238, 37, 480, 496],
    ['hero-brace', 223, 598, 600, 432],
    ['hero-down', 158, 1191, 704, 312],
  ] as const) {
    const pose = textures.createCanvas(key, width / 8, height / 8)
    if (!pose) continue
    pose.context.imageSmoothingQuality = 'high'
    pose.context.drawImage(fall, left, top, width, height, 0, 0, width / 8, height / 8)
    pose.refresh()
  }
  const source = textures.get('hero').getSourceImage() as HTMLImageElement
  // Keep the dress and tail intact while each leg swings from its hip.
  steps.forEach(([rearX, rearLift, frontX, frontLift], index) => {
    const texture = textures.createCanvas(heroWalkFrames[index]!, source.width, source.height)
    if (!texture) return
    const ctx = texture.context
    const hipY = 58
    const drawLeg = (x: number, width: number, stride: number, lift: number) => {
      for (let y = hipY; y < 66; y++) {
        const swing = (y - hipY) / 7
        ctx.drawImage(source, x, y, width, 1, x + Math.round(swing * stride), y - Math.round(swing * lift), width, 1)
      }
    }
    ctx.drawImage(source, 0, hipY, 51, 8, 0, hipY, 51, 8)
    drawLeg(51, 10, rearX, rearLift)
    drawLeg(61, 10, frontX, frontLift)
    ctx.drawImage(source, 0, 0, source.width, hipY, 0, 0, source.width, hipY)
    texture.refresh()
  })
}

export function buildRescueWalk(textures: Phaser.Textures.TextureManager) {
  const actors = [
    { art: 'rescue-kimi', knee: 130, split: 81 },
    { art: 'rescue-glm', knee: 138, split: 78 },
  ]
  for (const { art, knee, split } of actors) {
    if (textures.exists(`${art}-walk-0`)) continue
    const source = textures.get(art).getSourceImage() as HTMLImageElement
    const { width, height } = source
    steps.forEach(([leftX, leftLift, rightX, rightLift], index) => {
      const frame = textures.createCanvas(`${art}-walk-${index}`, width, height)!
      const ctx = frame.context
      for (let y = knee; y < height; y++) {
        const flex = (y - knee) / (height - knee)
        ctx.drawImage(source, 0, y, split, 1, Math.round(leftX * flex), y - Math.round(leftLift * 2 * flex), split, 1)
        ctx.drawImage(source, split, y, width - split, 1,
          split + Math.round(rightX * flex), y - Math.round(rightLift * 2 * flex), width - split, 1)
      }
      ctx.drawImage(source, 0, 0, width, knee, 0, 0, width, knee)
      frame.refresh()
    })
  }
}
