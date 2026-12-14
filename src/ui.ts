import { heroArt } from './character-art'
import { localizeShell, tr } from './localization'
import { session, sound } from './session'

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing interface element: ${id}`)
  return node as T
}

type Screen = 'title' | 'hud' | 'story' | 'loading'
type Dialog = { title: string; description?: string; settings?: boolean; primary: string; secondary: string; accept: () => void; cancel: () => void }
type BossVitals = { name: string; key?: string; hp: number; active: boolean }

const screens: Screen[] = ['title', 'hud', 'story', 'loading']
const music = element<HTMLInputElement>('music')
const effects = element<HTMLInputElement>('effects')
const reduceShake = element<HTMLInputElement>('reduce-shake')
const dialog = element('dialog')
const dialogPrimary = element<HTMLButtonElement>('dialog-primary')
const dialogSecondary = element<HTMLButtonElement>('dialog-secondary')
const soundButton = element<HTMLButtonElement>('audio-toggle')
const fullscreen = element<HTMLButtonElement>('fullscreen')
const frame = element('screen-frame')
const hud = element('hud')
const banner = element('announcement')
let dialogActions: Dialog | undefined

localizeShell()
document.addEventListener('contextmenu', event => event.preventDefault())

function setBar(id: string, amount: number) {
  const target = element(id)
  const value = Math.max(0, Math.min(100, Math.round(amount)))
  if (target.getAttribute('aria-valuenow') === String(value)) return
  target.style.setProperty('--fill', String(value / 100))
  target.setAttribute('aria-valuenow', String(value))
}

function updateSoundButton() {
  soundButton.setAttribute('aria-pressed', String(!session.settings.muted))
  soundButton.textContent = session.settings.muted ? tr('声音关', 'Sound off') : tr('声音开', 'Sound on')
}

function fitFrame() {
  const spacing = innerWidth > 600 ? 40 : 18
  const available = Math.min(innerWidth - spacing, Math.max(280, (innerHeight - 102) * 16 / 9) + 8, 1288)
  const canvasWidth = available >= 1288 ? 1280 : available
  document.documentElement.style.setProperty('--frame-width', `${Math.round(available >= 1288 ? canvasWidth + 8 : canvasWidth)}px`)
}

soundButton.addEventListener('click', () => {
  sound.unlock()
  session.updateSettings({ muted: !session.settings.muted })
  sound.refresh()
  updateSoundButton()
  soundButton.blur()
})
fullscreen.addEventListener('click', () => {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
  else if (frame.requestFullscreen) void frame.requestFullscreen().catch(() => undefined)
  fullscreen.blur()
})
const languageSwitch = element('language-switch')
languageSwitch.addEventListener('click', event => {
  if (element('title').hidden && !window.confirm(tr(
    '切换语言会返回标题画面，未保存的进度会丢失。继续吗？',
    'Switching languages returns you to the title screen. Unsaved progress will be lost. Continue?',
  ))) {
    event.preventDefault()
    languageSwitch.blur()
  }
})
const touchLayout = matchMedia('(pointer: coarse), (any-pointer: coarse) and (max-width: 1024px)')
const actions = document.querySelector<HTMLElement>('.cabinet-actions')!
function arrangeActions() {
  document.documentElement.classList.toggle('mobile', touchLayout.matches)
  if (touchLayout.matches) {
    actions.prepend(languageSwitch)
    element('title').prepend(actions)
    fullscreen.hidden = !document.fullscreenEnabled
  } else {
    document.querySelector('.cabinet-header')!.append(actions)
    fullscreen.hidden = false
    if (document.fullscreenElement) element('title').prepend(languageSwitch)
    else soundButton.before(languageSwitch)
  }
}
arrangeActions()
touchLayout.addEventListener('change', arrangeActions)
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? tr('退出全屏', 'Exit Fullscreen') : tr('全屏', 'Fullscreen')
  arrangeActions()
  if (touchLayout.matches && document.fullscreenElement) {
    const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> }
    void orientation?.lock?.('landscape').catch(() => undefined)
  }
})
music.addEventListener('input', () => { session.updateSettings({ music: music.valueAsNumber }); sound.refresh() })
effects.addEventListener('input', () => { session.updateSettings({ effects: effects.valueAsNumber }); sound.refresh() })
reduceShake.addEventListener('change', () => { session.updateSettings({ reduceShake: reduceShake.checked }) })
dialogPrimary.addEventListener('click', () => { sound.unlock(); dialogActions?.accept() })
dialogSecondary.addEventListener('click', () => { sound.unlock(); dialogActions?.cancel() })
dialog.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return
  const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button, input')).filter(node => node.offsetParent !== null)
  const first = focusable[0]
  const last = focusable.at(-1)
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
  if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
})
window.addEventListener('resize', fitFrame)
fitFrame()
updateSoundButton()
element<HTMLImageElement>('portrait').src = heroArt.portrait
export const ui = {
  show(screen: Screen) {
    for (const id of screens) element(id).hidden = id !== screen
    element('move-keys').hidden = screen === 'story' || screen === 'loading'
    this.closeDialog()
    this.hint('', '')
    this.announce('', '')
    this.distillation()
  },
  menu(continueGame: boolean) {
    const credits = session.run?.checkpoint === 'complete' && !session.run.pendingStory
    element('start-label').textContent = credits ? tr('观看结局', 'Watch Ending')
      : continueGame ? tr('继续游戏', 'Continue') : tr('开始游戏', 'Start Game')
    element('new-run').hidden = !continueGame
  },
  version() {
    element('version').textContent = session.run?.version ?? 'DeepSeek LLM'
  },
  hideHud() {
    hud.hidden = true
    element('move-keys').hidden = true
  },
  showdownControls(enabled: boolean) {
    hud.classList.toggle('is-showdown', enabled)
    element('showdown-hud').hidden = !enabled
  },
  showdownVitals(bars: BossVitals[]) {
    for (const bar of bars) {
      const id = `rival-${bar.key}`
      setBar(id, bar.hp)
      const card = element(id).parentElement!
      const down = bar.hp === 0
      card.classList.toggle('is-attacking', bar.active && !down)
      card.classList.toggle('is-down', down)
      const label = card.querySelector('small')!
      const status = down ? tr('击败', 'Defeated') : bar.active ? tr('进攻', 'Attacking') : ''
      if (label.textContent !== status) label.textContent = status
    }
  },
  vitals(hp: number, boss?: BossVitals) {
    const healthText = element('health-text')
    const health = `${Math.max(0, Math.ceil(hp))} / 100`
    if (healthText.textContent !== health) healthText.textContent = health
    setBar('health-bar', hp)
    element('health-bar').classList.toggle('is-critical', hp <= 25)
    const bossHud = element('boss-hud')
    if (bossHud.hidden !== !boss) bossHud.hidden = !boss
    if (boss) {
      setBar('boss-bar', boss.hp)
      const name = element('boss-name')
      if (name.textContent !== boss.name) {
        name.textContent = boss.name
        element('boss-bar').setAttribute('aria-label', tr(`${boss.name} 生命`, `${boss.name} health`))
      }
      const state = element('boss-state')
      const status = boss.hp === 0 ? tr('已击败', 'Defeated') : boss.active ? tr('进攻', 'Attacking') : ''
      if (state.textContent !== status) state.textContent = status
    }
  },
  objective(text: string) { element('objective').textContent = text },
  bubble(charge?: number) {
    const skill = element('bubble-skill')
    if (skill.hidden !== (charge === undefined)) skill.hidden = charge === undefined
    if (charge === undefined) return
    setBar('bubble-charge', Math.floor(charge * 100))
    skill.classList.toggle('cooling', charge < 1)
  },
  distillation(progress?: number, label = tr('蒸馏中…', 'Distilling…')) {
    const panel = element('distillation')
    const hidden = progress === undefined
    if (panel.hidden !== hidden) {
      panel.hidden = hidden
      element('objective').hidden = !hidden
    }
    if (progress === undefined) return
    const heading = element('distillation-label')
    if (heading.textContent !== label) heading.textContent = label
    const value = Math.floor(progress * 100)
    setBar('distillation-bar', value)
    const percent = element('distillation-percent')
    const text = `${value}%`
    if (percent.textContent !== text) percent.textContent = text
  },
  hint(key: string, description: string, combat = false) {
    if (touchLayout.matches) {
      if (key === '→ / D' || key === tr('方向键', 'Arrows')) key = tr('摇杆', 'Stick')
      if (key === tr('K 或鼠标右键', 'K or right click')) key = tr('蒸馏', 'Distill')
    }
    const hint = element('hint')
    hint.classList.toggle('is-combat', combat)
    const hidden = !key && !description
    if (hint.hidden === hidden && hint.querySelector('span')?.textContent === key && hint.querySelector('p')?.textContent === description) return
    hint.hidden = hidden
    hint.querySelector('span')!.textContent = key
    hint.querySelector('p')!.textContent = description
  },
  announce(heading: string, description: string, aboveHero = false) {
    banner.classList.toggle('is-above-hero', aboveHero)
    banner.hidden = !heading
    banner.querySelector('strong')!.textContent = heading
    banner.querySelector('span')!.textContent = description
  },
  positionHeroNotice(x: number, y: number) {
    hud.style.setProperty('--anchor-x', `${x * 100}cqw`)
    hud.style.setProperty('--anchor-y', `${y * 100}%`)
  },
  story(index: number, total: number, label: string, title: string, description: string) {
    element('story-index').textContent = `${index + 1} / ${total}`
    element('story-label').textContent = label
    element('story-title').textContent = title
    element('story-description').textContent = description
  },
  openDialog(actions: Dialog) {
    dialogActions = actions
    element('dialog-title').textContent = actions.title
    element('dialog-description').textContent = actions.description ?? ''
    element('dialog-description').hidden = !actions.description
    element('settings').hidden = !actions.settings
    music.value = String(session.settings.music)
    effects.value = String(session.settings.effects)
    reduceShake.checked = session.settings.reduceShake
    dialogPrimary.textContent = actions.primary
    dialogSecondary.textContent = actions.secondary
    dialog.hidden = false
    dialogPrimary.focus()
  },
  cancelDialog() { dialogActions?.cancel() },
  closeDialog() {
    if (document.activeElement instanceof HTMLElement && dialog.contains(document.activeElement)) document.activeElement.blur()
    dialog.hidden = true
    dialogActions = undefined
  },
}
