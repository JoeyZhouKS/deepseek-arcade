import { readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => mode !== 'release' ? {} : {
  base: './',
  plugins: [{
    name: 'release-webp',
    apply: 'build',
    async writeBundle({ dir }) {
      const { default: sharp } = await import('sharp')
      const files = await readdir('public/assets')
      const pending = files.filter(file => file.endsWith('.png'))
      async function compress() {
        while (pending.length) {
          const file = pending.pop()
          const target = file.replace(/\.png$/, '.webp')
          if (files.includes(target)) throw new Error('Duplicate asset: ' + target)
          const source = join(dir, 'assets', file)
          const image = sharp(source)
          const { hasAlpha } = await image.metadata()
          // Keep sprite edges and animation frames lossless.
          await image.webp(hasAlpha ? { lossless: true } : { quality: 93 })
            .toFile(join(dir, 'assets', target))
          await unlink(source)
        }
      }
      await Promise.all(Array.from({ length: 4 }, compress))
    },
  }],
})
