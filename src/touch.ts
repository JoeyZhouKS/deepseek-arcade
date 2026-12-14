import { keys } from './session'
import { element } from './ui'

const stick = element('stick')
const knob = stick.querySelector('i')!
const portrait = matchMedia('(orientation: portrait)')
const releases: (() => void)[] = []

// Each control owns one pointer, so moving and holding an attack are independent.
function bindControl(node: HTMLElement, update: (event: PointerEvent | null) => void) {
  let owner: number | undefined
  function release(event?: PointerEvent) {
    if (owner === undefined || (event && event.pointerId !== owner)) return
    owner = undefined
    node.classList.remove('held')
    update(null)
  }
  releases.push(release)
  node.addEventListener('pointerdown', event => {
    event.preventDefault()
    if (owner !== undefined || event.button !== 0) return
    owner = event.pointerId
    node.setPointerCapture(owner)
    node.classList.add('held')
    update(event)
  })
  node.addEventListener('pointermove', event => {
    if (event.pointerId === owner) update(event)
  })
  node.addEventListener('pointerup', release)
  node.addEventListener('pointercancel', release)
  node.addEventListener('lostpointercapture', release)
}

bindControl(stick, event => {
  let x = 0, y = 0
  if (event) {
    const rect = stick.getBoundingClientRect()
    const dx = event.clientX - rect.left - rect.width / 2
    const dy = event.clientY - rect.top - rect.height / 2
    // Undo the clockwise CSS rotation before determining game directions.
    x = portrait.matches ? dy : dx
    y = portrait.matches ? -dx : dy
    const distance = Math.hypot(x, y)
    if (distance < rect.width * .08) x = y = 0
    else {
      const scale = Math.min(1, rect.width * .30 / distance)
      x *= scale
      y *= scale
    }
  }
  knob.style.transform = 'translate(' + x + 'px,' + y + 'px)'
  const threshold = Math.hypot(x, y) * .38
  keys.setTouch('ArrowLeft', x < -threshold)
  keys.setTouch('ArrowRight', x > threshold)
  keys.setTouch('ArrowUp', y < -threshold)
  keys.setTouch('ArrowDown', y > threshold)
})
bindControl(element('touch-j'), event => keys.setTouch('KeyJ', !!event))
bindControl(element('touch-k'), event => keys.setTouch('KeyK', !!event))
element('touch-pause').onclick = () => keys.queuePress('Escape')

function releaseAll() { releases.forEach(release => release()) }
window.addEventListener('blur', releaseAll)
window.addEventListener('resize', releaseAll)
document.addEventListener('visibilitychange', releaseAll)
const observer = new MutationObserver(releaseAll)
for (const id of ['dialog', 'hud']) observer.observe(element(id), { attributeFilter: ['hidden'] })
