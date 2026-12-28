import { setWorldConstructor, World, IWorldOptions } from '@cucumber/cucumber'
import { ensureDesktopApp } from './desktopApp.js'

export const HELIX_PORT = Number(process.env.HELIX_PORT ?? 7420)

export type ScreenName = 'Timer' | 'Sessions' | 'Settings' | 'About'

const SCREEN_IDS: Record<ScreenName, string> = {
  Timer: 'timer',
  Sessions: 'sessions',
  Settings: 'settings',
  About: 'about',
}

export type HelixState = {
  version: string
  screen: { id: string; title: string; actions: string[] }
  timer: {
    phase: string
    remainingSeconds: number
    totalSeconds: number
    completedFocusCount: number
    running: boolean
  }
  settings: {
    focusMinutes: number
    breakMinutes: number
    theme: string
    soundEnabled: boolean
  }
  sessions: {
    count: number
    totalFocusSeconds: number
    items: Array<{ id: string; completed: boolean; label: string; focusSeconds: number }>
  }
}

export class HelixWorld extends World {
  readonly port = HELIX_PORT
  readonly baseUrl = `http://127.0.0.1:${this.port}`
  lastState?: HelixState

  constructor(options: IWorldOptions) {
    super(options)
  }

  screenId(name: ScreenName): string {
    return SCREEN_IDS[name]
  }

  async startDesktopApp(): Promise<void> {
    await ensureDesktopApp(this.port)
  }

  async state(): Promise<HelixState> {
    const res = await fetch(`${this.baseUrl}/api/state`)
    if (!res.ok) throw new Error(`GET /api/state failed: ${res.status}`)
    this.lastState = (await res.json()) as HelixState
    return this.lastState
  }

  async navigate(screen: ScreenName): Promise<HelixState> {
    const res = await fetch(`${this.baseUrl}/api/navigate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ screen: this.screenId(screen) }),
    })
    if (!res.ok) throw new Error(`navigate failed: ${await res.text()}`)
    this.lastState = (await res.json()) as HelixState
    return this.lastState
  }

  async press(actionLabel: string): Promise<HelixState> {
    const action = labelToAction(actionLabel)
    const res = await fetch(`${this.baseUrl}/api/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    if (!res.ok) throw new Error(`action "${action}" failed: ${await res.text()}`)
    this.lastState = (await res.json()) as HelixState
    return this.lastState
  }

  async tick(seconds: number): Promise<HelixState> {
    const res = await fetch(`${this.baseUrl}/api/tick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seconds }),
    })
    if (!res.ok) throw new Error(`tick failed: ${await res.text()}`)
    this.lastState = (await res.json()) as HelixState
    return this.lastState
  }
}

function labelToAction(label: string): string {
  const map: Record<string, string> = {
    'Start focus': 'start',
    Pause: 'pause',
    Resume: 'resume',
    Reset: 'reset',
    Skip: 'skip',
    'Start break': 'start_break',
    'Clear history': 'clear',
    Ember: 'theme_ember',
    Frost: 'theme_frost',
    Moss: 'theme_moss',
    'Increase focus': 'focus_plus',
    'Decrease focus': 'focus_minus',
    'Increase break': 'break_plus',
    'Decrease break': 'break_minus',
    'Toggle sound': 'toggle_sound',
    Timer: 'goto_timer',
    Sessions: 'goto_sessions',
    Settings: 'goto_settings',
    About: 'goto_about',
  }
  const action = map[label]
  if (!action) throw new Error(`Unknown desktop control label: ${label}`)
  return action
}

setWorldConstructor(HelixWorld)
