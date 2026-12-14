export function imagePath(name: string) {
  const extension = import.meta.env.MODE === 'release' ? 'webp' : 'png'
  return `assets/${name}.${extension}`
}
