import cues from './audio-cues.json'

type Cue = keyof typeof cues
type SustainedCue = 'distill-suction' | 'reflect'
type Track = 'title' | 'story' | 'port' | 'city' | 'google' | 'openai' | 'anthropic' | 'upper'
  | 'showdown' | 'blackout' | 'rescue' | 'finale' | 'boss' | 'quiet' | 'whaleback'
type Levels = { muted: boolean; music: number; effects: number }

async function load(context: AudioContext, file: string) {
  try {
    const response = await fetch(file)
    if (!response.ok) throw new Error(String(response.status))
    return await context.decodeAudioData(await response.arrayBuffer())
  } catch (error) {
    console.warn(`Can't load audio: ${file}`, error)
    return undefined
  }
}

function createMixer() {
  const context = new AudioContext({ latencyHint: 'interactive' })
  const music = context.createGain()
  const duck = context.createGain()
  const effects = context.createGain()
  const master = context.createGain()
  const compressor = context.createDynamicsCompressor()
  compressor.threshold.value = -8
  compressor.knee.value = 6
  compressor.ratio.value = 10
  compressor.attack.value = .002
  compressor.release.value = .14
  master.gain.value = 0
  music.connect(duck).connect(compressor)
  effects.connect(compressor)
  compressor.connect(master).connect(context.destination)

  const bank = load(context, 'audio/effects.ogg')
  const sami = load(context, 'assets/cairo-sami.mp3')
  return { context, music, duck, effects, master, bank, sami }
}

// Small pitch differences keep consecutive attacks distinct. Keep musical cues in tune.
const variation: Partial<Record<Cue, number>> = {
  'swing': .08, 'heavy-swing': .05, 'hit': .065, 'heavy-hit': .04, 'spit': .065, 'charge': .06,
}
const cooldown: Partial<Record<Cue, number>> = { warning: .14, card: .075, b300: .125, spit: .055, charge: .055 }
const accents: Partial<Record<Cue, number>> = { 'distill-suction': 1.4, victory: 1.3, evolve: 1, publish: .65, radio: 1 }

export class Soundtrack {
  private mixer?: ReturnType<typeof createMixer>
  private track: Track = 'title'
  private loop?: { source: AudioBufferSourceNode; fade: GainNode }
  private paused = false
  private suspendTimer?: number
  private active = new Set<AudioBufferSourceNode>()
  private sustained?: { cue: SustainedCue; start: number; source: AudioBufferSourceNode; fade: GainNode }
  private lastPlayed = new Map<Cue, number>()
  private voice?: AudioBufferSourceNode
  private voiceId = 0
  private transition = 0

  constructor(private readonly settings: Levels) {
    window.addEventListener('pointerdown', () => this.unlock())
    document.addEventListener('visibilitychange', () => this.refresh())
  }

  unlock() {
    if (!this.mixer) {
      if (!window.AudioContext) return
      this.mixer = createMixer()
      this.refresh()
      void this.changeMusic()
    } else if (!this.paused && this.mixer.context.state === 'suspended') {
      void this.mixer.context.resume().catch(() => undefined)
    }
  }

  refresh() {
    if (!this.mixer) return
    const { context, music, effects, master } = this.mixer
    const now = context.currentTime
    const silent = this.paused || document.hidden
    music.gain.setTargetAtTime(this.settings.music / 100, now, .012)
    effects.gain.setTargetAtTime(this.settings.effects / 100, now, .012)
    master.gain.setTargetAtTime(this.settings.muted || silent ? 0 : .76, now, .005)
    // Fade before freezing the audio clock. Sustained effects resume in sync with animations.
    window.clearTimeout(this.suspendTimer)
    if (silent) {
      this.suspendTimer = window.setTimeout(() => { void context.suspend() }, 40)
    } else {
      void context.resume().catch(() => undefined)
    }
  }

  pause(paused: boolean) {
    this.paused = paused
    this.refresh()
  }

  setTrack(track: Track) {
    if (this.track === track) return
    this.stopVoice()
    if (this.paused || track === 'title') {
      for (const source of this.active) source.stop()
      this.sustained = undefined
      this.lastPlayed.clear()
      this.duckMusic(1, 0)
    }
    this.track = track
    void this.changeMusic()
  }

  private async changeMusic() {
    if (!this.mixer) return
    const { context, music } = this.mixer
    const id = ++this.transition
    if (this.loop) {
      const { source, fade } = this.loop
      fade.gain.setTargetAtTime(0, context.currentTime, .105)
      source.stop(context.currentTime + .6)
      this.loop = undefined
    }
    if (this.track === 'quiet') return
    const buffer = await load(context, `audio/${this.track}.ogg`)
    // A level can change again while the previous request is still decoding.
    if (!buffer || id !== this.transition) return
    const source = context.createBufferSource()
    const fade = context.createGain()
    source.buffer = buffer
    source.loop = true
    source.connect(fade).connect(music)
    fade.gain.value = 0
    fade.gain.setTargetAtTime(1, context.currentTime, .095)
    source.start()
    this.loop = { source, fade }
  }

  private duckMusic(level: number, duration: number) {
    if (!this.mixer) return
    const { context, duck } = this.mixer
    const now = context.currentTime
    duck.gain.cancelScheduledValues(now)
    duck.gain.setTargetAtTime(level, now, .032)
    if (duration > 0) duck.gain.setTargetAtTime(1, now + duration, .18)
  }

  async playGreeting() {
    if (!this.mixer || this.settings.muted || !this.settings.effects) return
    this.stopVoice()
    const { context, effects, sami } = this.mixer
    const id = this.voiceId
    const buffer = await sami
    if (!buffer || id !== this.voiceId) return
    const voice = context.createBufferSource()
    voice.buffer = buffer
    voice.connect(effects)
    voice.onended = () => { if (this.voice === voice) this.voice = undefined }
    this.voice = voice
    this.duckMusic(.28, buffer.duration)
    voice.start()
  }

  stopVoice() {
    this.voiceId++
    if (!this.voice) return
    this.voice.stop()
    this.voice = undefined
    this.duckMusic(1, 0)
  }

  // Phaser caps long frames. A sustained sound can run ahead of its animation during a stall.
  syncEffect(cue: SustainedCue, elapsed: number) {
    if (!this.mixer || this.sustained?.cue !== cue) return
    const position = this.mixer.context.currentTime - this.sustained.start
    if (Math.abs(position - elapsed) > .085) void this.play(cue, elapsed)
  }

  async play(cue: Cue, elapsed = 0) {
    if (!this.mixer || this.paused || this.settings.muted || !this.settings.effects) return
    const { context, effects, bank } = this.mixer
    const start = context.currentTime
    const buffer = await bank
    if (!buffer || this.paused || context.currentTime - start > .2) return
    if (start - (this.lastPlayed.get(cue) ?? -Infinity) < (cooldown[cue] ?? .025)) return
    this.lastPlayed.set(cue, start)
    const source = context.createBufferSource()
    const [offset = 0, length = 0] = cues[cue]
    if (elapsed >= length) return
    source.buffer = buffer
    const range = variation[cue]
    if (range) source.playbackRate.value = 1 + (Math.random() * 2 - 1) * range
    if (cue === 'distill-suction' || cue === 'reflect') {
      const now = context.currentTime
      if (this.sustained) {
        this.sustained.fade.gain.setTargetAtTime(0, now, .008)
        this.sustained.source.stop(now + .05)
      }
      const fade = context.createGain()
      fade.gain.value = 0
      fade.gain.setTargetAtTime(1, now, .008)
      source.connect(fade).connect(effects)
      this.sustained = { cue, start: now - elapsed, source, fade }
    } else source.connect(effects)
    this.active.add(source)
    source.onended = () => {
      this.active.delete(source)
      if (this.sustained?.source === source) this.sustained = undefined
    }
    const duration = accents[cue]
    if (duration && !this.voice && duration > elapsed) this.duckMusic(.52, duration - elapsed)
    source.start(0, offset + elapsed, length - elapsed)
  }
}
