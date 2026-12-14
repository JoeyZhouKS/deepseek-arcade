import { Soundtrack } from './audio'
import type { CardLoot } from './combat'

export const SAVE_KEY = 'deepseek-arcade.run.v1'
const SETTINGS_KEY = 'deepseek-arcade.settings.v1'

const portCheckpoints = ['dock', 'yard', 'boss', 'distill', 'escape'] as const
const cityCheckpoints = ['city', 'city-relay', 'city-boss'] as const
const googleCheckpoints = ['google', 'google-flash', 'google-boss'] as const
const openaiCheckpoints = ['openai', 'openai-eval', 'openai-boss'] as const
const anthropicCheckpoints = ['anthropic', 'anthropic-eval', 'anthropic-boss'] as const
const upperCheckpoints = ['anthropic-upper', 'anthropic-review', 'anthropic-servers', 'anthropic-upper-boss'] as const
const finaleCheckpoints = ['blackout-arena'] as const
const checkpoints = [...portCheckpoints, ...cityCheckpoints, ...googleCheckpoints, ...openaiCheckpoints, ...anthropicCheckpoints,
  ...upperCheckpoints, 'showdown', 'blackout', ...finaleCheckpoints, 'complete'] as const
export type PortCheckpoint = typeof portCheckpoints[number]
export type CityCheckpoint = typeof cityCheckpoints[number]
export type GoogleCheckpoint = typeof googleCheckpoints[number]
export type OpenAICheckpoint = typeof openaiCheckpoints[number]
export type AnthropicCheckpoint = typeof anthropicCheckpoints[number]
export type UpperCheckpoint = typeof upperCheckpoints[number]
export type FinaleCheckpoint = typeof finaleCheckpoints[number]
export type Checkpoint = typeof checkpoints[number]
export type StoryId = 'port-prologue' | 'port-gemini' | 'v2-opening' | 'v3-opening' | 'r1-opening' | 'v31-opening' | 'v32-opening' | 'v41-flash-opening'
  | 'v41-pro-opening' | 'blackout-attack' | 'blackout-rescue' | 'v99-awakening' | 'finale-ending'
export type BossSample = { art: string; x: number; y: number; face: -1 | 1; distilled: boolean }
export type Run = {
  checkpoint: Checkpoint
  version: 'DeepSeek LLM' | 'DeepSeek-V2' | 'DeepSeek-V2.5' | 'DeepSeek-V3' | 'DeepSeek-R1' | 'DeepSeek-V3.1' | 'DeepSeek-V3.2'
    | 'DeepSeek-V4 Pro' | 'DeepSeek-V4.1 Flash' | 'DeepSeek-V4.1 Pro' | 'DeepSeek-V99 Pro'
  skills: ('twin-fish' | 'platform' | 'reasoning' | 'replay' | 'dash-decoy' | 'glm' | 'counter')[]
  rewards: ('silicon-valley' | 'dialog-city' | 'google-campus' | 'openai-office' | 'anthropic-office' | 'anthropic-upper' | 'three-way-showdown' | 'central-rack')[]
  seen: StoryId[]
  pendingStory: StoryId | null
  bossSamples?: BossSample[]
  bossCards?: CardLoot[]
  cityCards: number
  googleCards: number
  openaiCards: number
  anthropicCards: number
  upperCards: number
}

export function isCityCheckpoint(checkpoint: Checkpoint | undefined): checkpoint is CityCheckpoint {
  return cityCheckpoints.some(room => room === checkpoint)
}

export function isGoogleCheckpoint(checkpoint: Checkpoint | undefined): checkpoint is GoogleCheckpoint {
  return googleCheckpoints.some(room => room === checkpoint)
}

export function isOpenAICheckpoint(checkpoint: Checkpoint | undefined): checkpoint is OpenAICheckpoint {
  return openaiCheckpoints.some(room => room === checkpoint)
}

export function isAnthropicCheckpoint(checkpoint: Checkpoint | undefined): checkpoint is AnthropicCheckpoint {
  return anthropicCheckpoints.some(room => room === checkpoint)
}

export function isUpperCheckpoint(checkpoint: Checkpoint | undefined): checkpoint is UpperCheckpoint {
  return upperCheckpoints.some(room => room === checkpoint)
}

export function isFinaleCheckpoint(checkpoint: Checkpoint | undefined): checkpoint is FinaleCheckpoint {
  return finaleCheckpoints.some(room => room === checkpoint)
}

function chapterOf(checkpoint: Checkpoint) {
  if (checkpoint === 'blackout' || isFinaleCheckpoint(checkpoint) || checkpoint === 'complete') return 8
  if (checkpoint === 'showdown') return 7
  if (isUpperCheckpoint(checkpoint)) return 6
  if (isAnthropicCheckpoint(checkpoint)) return 5
  if (isOpenAICheckpoint(checkpoint)) return 4
  if (isGoogleCheckpoint(checkpoint)) return 3
  return isCityCheckpoint(checkpoint) ? 2 : 1
}

type Settings = { muted: boolean; music: number; effects: number; reduceShake: boolean }

function load(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}

function store(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* The current tab can still play. */ }
}

type SavedProgress = Partial<Pick<Run, 'cityCards' | 'googleCards' | 'openaiCards' | 'anthropicCards' | 'upperCards'>>

function progress(checkpoint: Checkpoint, savedStories: readonly StoryId[], saved: SavedProgress = {}): Run {
  const chapter = chapterOf(checkpoint)
  const v2 = chapter >= 2 || checkpoint === 'escape'
  const v3 = chapter >= 3
  const platform = checkpoint === 'city-boss' || v3
  const sawPrologue = checkpoint !== 'dock' || savedStories.includes('port-prologue')
  const sawPortBriefing = checkpoint !== 'dock' && (checkpoint !== 'yard' || savedStories.includes('port-gemini'))
  const sawV2Opening = chapter >= 2 && (checkpoint !== 'city' || savedStories.includes('v2-opening'))
  const sawV3Opening = v3 && (checkpoint !== 'google' || savedStories.includes('v3-opening'))
  const sawR1Opening = chapter >= 4 && (checkpoint !== 'openai' || savedStories.includes('r1-opening'))
  const sawV31Opening = chapter >= 5 && (checkpoint !== 'anthropic' || savedStories.includes('v31-opening'))
  const sawV32Opening = chapter >= 6 && (checkpoint !== 'anthropic-upper' || savedStories.includes('v32-opening'))
  const sawFlashOpening = chapter >= 7 && (checkpoint !== 'showdown' || savedStories.includes('v41-flash-opening'))
  const complete = checkpoint === 'complete'
  const rescued = isFinaleCheckpoint(checkpoint) || complete
  const sawAwakening = complete || (checkpoint === 'blackout-arena' && savedStories.includes('v99-awakening'))
  const sawEnding = complete && savedStories.includes('finale-ending')
  const sawProOpening = chapter === 8 && (rescued || savedStories.includes('v41-pro-opening'))
  const sawBlackout = sawProOpening && (rescued || savedStories.includes('blackout-attack'))
  const seen: StoryId[] = []
  if (sawPrologue) seen.push('port-prologue')
  if (sawPortBriefing) seen.push('port-gemini')
  if (sawV2Opening) seen.push('v2-opening')
  if (sawV3Opening) seen.push('v3-opening')
  if (sawR1Opening) seen.push('r1-opening')
  if (sawV31Opening) seen.push('v31-opening')
  if (sawV32Opening) seen.push('v32-opening')
  if (sawFlashOpening) seen.push('v41-flash-opening')
  if (sawProOpening) seen.push('v41-pro-opening')
  if (sawBlackout) seen.push('blackout-attack')
  if (rescued) seen.push('blackout-rescue')
  if (sawAwakening) seen.push('v99-awakening')
  if (sawEnding) seen.push('finale-ending')
  const skills: Run['skills'] = v2 ? ['twin-fish'] : []
  if (platform) skills.push('platform')
  if (chapter >= 4) skills.push('reasoning')
  if (chapter >= 4 && checkpoint !== 'openai') skills.push('replay')
  if (chapter >= 5) skills.push('dash-decoy')
  if (chapter >= 5 && checkpoint !== 'anthropic') skills.push('glm')
  if (chapter >= 6) skills.push('counter')
  const rewards: Run['rewards'] = []
  if (chapter >= 2) rewards.push('silicon-valley')
  if (chapter >= 3) rewards.push('dialog-city')
  if (chapter >= 4) rewards.push('google-campus')
  if (chapter >= 5) rewards.push('openai-office')
  if (chapter >= 6) rewards.push('anthropic-office')
  if (chapter >= 7) rewards.push('anthropic-upper')
  if (chapter === 8) rewards.push('three-way-showdown')
  if (complete) rewards.push('central-rack')
  const finaleStory = checkpoint === 'blackout' ? !sawProOpening ? 'v41-pro-opening' : !sawBlackout ? 'blackout-attack' : 'blackout-rescue'
    : checkpoint === 'blackout-arena' && !sawAwakening ? 'v99-awakening'
      : complete && !sawEnding ? 'finale-ending' : null
  const pendingStory = !sawPrologue ? 'port-prologue' : checkpoint === 'yard' && !sawPortBriefing ? 'port-gemini'
    : chapter >= 2 && !sawV2Opening ? 'v2-opening'
    : v3 && !sawV3Opening ? 'v3-opening' : chapter >= 4 && !sawR1Opening ? 'r1-opening'
      : chapter >= 5 && !sawV31Opening ? 'v31-opening' : chapter >= 6 && !sawV32Opening ? 'v32-opening'
        : chapter >= 7 && !sawFlashOpening ? 'v41-flash-opening' : finaleStory
  const v4 = checkpoint === 'anthropic-servers' || checkpoint === 'anthropic-upper-boss'
  return {
    checkpoint,
    version: sawAwakening ? 'DeepSeek-V99 Pro'
      : sawFlashOpening ? 'DeepSeek-V4.1 Pro' : chapter === 7 ? 'DeepSeek-V4.1 Flash' : v4 ? 'DeepSeek-V4 Pro'
      : chapter === 6 ? 'DeepSeek-V3.2' : chapter === 5 ? 'DeepSeek-V3.1' : chapter === 4 ? 'DeepSeek-R1' : v3 ? 'DeepSeek-V3'
      : checkpoint === 'city-boss' ? 'DeepSeek-V2.5' : v2 ? 'DeepSeek-V2' : 'DeepSeek LLM',
    skills,
    rewards,
    seen,
    pendingStory,
    cityCards: chapter >= 2 && checkpoint !== 'city' ? savedCardCount(saved.cityCards) : 0,
    googleCards: v3 && checkpoint !== 'google' ? savedCardCount(saved.googleCards) : 0,
    openaiCards: chapter >= 4 && checkpoint !== 'openai' ? savedCardCount(saved.openaiCards) : 0,
    anthropicCards: chapter >= 5 && checkpoint !== 'anthropic' ? savedCardCount(saved.anthropicCards) : 0,
    upperCards: chapter >= 6 && checkpoint !== 'anthropic-upper' ? savedCardCount(saved.upperCards) : 0,
  }
}

function savedCardCount(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
}

function applyOutpostUpgrade(run: Run) {
  if (run.checkpoint === 'city-relay' && run.bossSamples?.some(sample => sample.art === 'dialog-core' && sample.distilled)) {
    run.version = 'DeepSeek-V2.5'
  }
}

const previousCheckpoints = {
  'city-bridge': 'city-boss',
  station: 'google', 'station-boss': 'google-boss',
  studio: 'openai', 'studio-flash': 'openai-eval', 'studio-boss': 'openai-boss',
  tower: 'anthropic', 'tower-hall': 'anthropic-eval', 'tower-boss': 'anthropic-boss',
  'tower-top': 'anthropic-upper', 'tower-platform': 'anthropic-review',
  'tower-counter': 'anthropic-servers', 'tower-top-boss': 'anthropic-upper-boss',
  'blackout-power': 'blackout-arena',
  'blackout-warehouse': 'complete', 'blackout-home': 'complete',
} as const satisfies Record<string, Checkpoint>

function readRun(): Run | null {
  const raw = load(SAVE_KEY) as (Omit<Partial<Run>, 'checkpoint' | 'seen'> & {
    checkpoint?: string; seen?: (StoryId | 'home-ending')[]; stationCards?: number; studioCards?: number; towerCards?: number
  }) | null
  const checkpoint = checkpoints.find(value => value === raw?.checkpoint)
    ?? Object.entries(previousCheckpoints).find(([old]) => old === raw?.checkpoint)?.[1]
  if (!raw || !checkpoint) return null
  // The old final encounter could save after the boss fell, before the player took its key.
  const resumeAt = checkpoint === 'blackout-arena' && Array.isArray(raw.bossSamples)
    && raw.bossSamples.some(sample => sample?.art === 'finale-demon') ? 'complete' : checkpoint
  const seen = Array.isArray(raw.seen) ? raw.seen.map(id => id === 'home-ending' ? 'finale-ending' as const : id) : []
  // Older builds saved immediately when the player clicked Start.
  if (checkpoint === 'dock' && !seen.includes('port-prologue')) return null
  // Older yard saves have already passed the location of the new briefing.
  if (checkpoint === 'yard' && raw.pendingStory !== 'port-gemini' && !seen.includes('port-gemini')) seen.push('port-gemini')
  const run = progress(resumeAt, seen, {
    ...raw,
    googleCards: raw.googleCards ?? raw.stationCards,
    openaiCards: raw.openaiCards ?? raw.studioCards,
    anthropicCards: raw.anthropicCards ?? raw.towerCards,
  })
  if (resumeAt !== 'complete' && Array.isArray(raw.bossSamples)) {
    run.bossSamples = raw.bossSamples.filter(sample => typeof sample?.art === 'string'
      && Number.isFinite(sample.x) && Number.isFinite(sample.y)
      && (sample.face === -1 || sample.face === 1) && typeof sample.distilled === 'boolean')
      .map(sample => sample.art === 'twin' ? { ...sample, art: 'dialog-core' } : sample)
  }
  if (resumeAt !== 'complete' && Array.isArray(raw.bossCards)) {
    run.bossCards = raw.bossCards.filter(card => typeof card?.model === 'string' && Number.isFinite(card.x) && Number.isFinite(card.y))
  }
  applyOutpostUpgrade(run)
  return run
}

function readVolume(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : fallback
}

function readSettings(): Settings {
  const raw = load(SETTINGS_KEY) as Partial<Settings> | null
  return {
    muted: raw?.muted === true,
    music: readVolume(raw?.music, 48),
    effects: readVolume(raw?.effects, 78),
    reduceShake: raw?.reduceShake === true,
  }
}

function saveRun(run: Run) {
  store(SAVE_KEY, run)
}

export const session = {
  run: readRun(),
  settings: readSettings(),
  newRun() {
    // A confirmed restart replaces the old save. finishStory saves the first checkpoint.
    if (this.run) {
      try { localStorage.removeItem(SAVE_KEY) } catch { /* Storage may be unavailable. */ }
    }
    this.run = progress('dock', [])
  },
  discardUnfinishedPrologue() {
    if (this.run?.pendingStory === 'port-prologue') this.run = null
  },
  reach(checkpoint: PortCheckpoint | CityCheckpoint | GoogleCheckpoint | OpenAICheckpoint | AnthropicCheckpoint | UpperCheckpoint | FinaleCheckpoint) {
    if (!this.run || chapterOf(checkpoint) !== chapterOf(this.run.checkpoint)
      || checkpoints.indexOf(checkpoint) <= checkpoints.indexOf(this.run.checkpoint)) return
    this.run = progress(checkpoint, this.run.seen, this.run)
    saveRun(this.run)
  },
  saveBossSamples(samples: BossSample[], cards: CardLoot[]) {
    if (!this.run) return
    this.run.bossSamples = samples
    this.run.bossCards = cards
    applyOutpostUpgrade(this.run)
    saveRun(this.run)
  },
  settlePort() {
    if (this.run?.checkpoint !== 'escape') return
    this.run = progress('city', this.run.seen)
    saveRun(this.run)
  },
  settleCity() {
    if (this.run?.checkpoint !== 'city-boss') return
    this.run = progress('google', this.run.seen, this.run)
    saveRun(this.run)
  },
  settleGoogle() {
    if (this.run?.checkpoint !== 'google-boss') return
    this.run = progress('openai', this.run.seen, this.run)
    saveRun(this.run)
  },
  settleOpenAI() {
    if (this.run?.checkpoint !== 'openai-boss') return
    this.run = progress('anthropic', this.run.seen, this.run)
    saveRun(this.run)
  },
  settleAnthropic() {
    if (this.run?.checkpoint !== 'anthropic-boss') return
    this.run = progress('anthropic-upper', this.run.seen, this.run)
    saveRun(this.run)
  },
  settleUpper() {
    if (this.run?.checkpoint !== 'anthropic-upper-boss') return
    this.run = progress('showdown', this.run.seen, this.run)
    saveRun(this.run)
  },
  settleShowdown() {
    if (this.run?.checkpoint !== 'showdown') return
    this.run = progress('blackout', this.run.seen, this.run)
    saveRun(this.run)
  },
  settleFinalBoss() {
    if (this.run?.checkpoint !== 'blackout-arena') return
    this.run = progress('complete', this.run.seen, this.run)
    saveRun(this.run)
  },
  finishStory() {
    if (!this.run?.pendingStory) return
    const checkpoint = this.run.pendingStory === 'blackout-rescue' ? 'blackout-arena' : this.run.checkpoint
    this.run = progress(checkpoint, [...this.run.seen, this.run.pendingStory], this.run)
    saveRun(this.run)
  },
  updateSettings(patch: Partial<Settings>) {
    Object.assign(this.settings, patch)
    store(SETTINGS_KEY, this.settings)
  },
}

const supportedKeys = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'KeyJ', 'KeyK', 'Enter', 'Escape',
])

class Keyboard {
  private touchHeld = new Set<string>()

  setTouch(code: string, active: boolean) {
    if (!active) this.touchHeld.delete(code)
    else if (!this.touchHeld.has(code)) {
      this.touchHeld.add(code)
      this.queuePress(code)
    }
  }
  private held = new Set<string>()
  private pressed = new Set<string>()

  constructor() {
    window.addEventListener('keydown', (event) => {
      if (!supportedKeys.has(event.code) || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.target instanceof HTMLElement && event.target.closest('input, button, a[href]') && event.code !== 'Escape') return
      event.preventDefault()
      if (event.repeat) return
      this.held.add(event.code)
      this.queuePress(event.code)
      sound.unlock()
    })
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code)
    })
    window.addEventListener('blur', () => this.reset())
  }

  down(...codes: string[]) { return codes.some(code => this.held.has(code) || this.touchHeld.has(code)) }
  queuePress(code: string) { this.pressed.add(code) }
  take(code: string) { return this.pressed.delete(code) }
  listenForContinue(isActive: () => boolean, advance: () => void, acceptsCode = (code: string) => code !== 'Escape') {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isActive() || !acceptsCode(event.code)
        || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.target instanceof HTMLElement && event.target.closest('input, button, a[href]')) return
      event.preventDefault()
      if (!event.repeat) advance()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }
  endFrame() { this.pressed.clear() }
  reset() { this.held.clear(); this.touchHeld.clear(); this.endFrame() }
}

export const sound = new Soundtrack(session.settings)
export const keys = new Keyboard()
