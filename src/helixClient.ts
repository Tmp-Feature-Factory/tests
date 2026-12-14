export type HelixScreenId = 'timer' | 'sessions' | 'settings' | 'about'

export type HelixState = {
  version: string
  screen: {
    id: HelixScreenId
    title: string
    actions: string[]
  }
  timer: {
    phase: 'idle' | 'focus' | 'break' | 'paused'
    remainingSeconds: number
    totalSeconds: number
    completedFocusCount: number
    running: boolean
  }
  settings: {
    focusMinutes: number
    breakMinutes: number
    longBreakMinutes: number
    sessionsUntilLongBreak: number
    soundEnabled: boolean
    theme: 'ember' | 'frost' | 'moss'
  }
  sessions: {
    count: number
    totalFocusSeconds: number
    items: Array<{
      id: string
      startedAt: string
      focusSeconds: number
      completed: boolean
      label: string
    }>
  }
  lastAction: string
}

export class HelixClient {
  constructor(private readonly baseUrl: string) {}

  async health(): Promise<{ ok: boolean; service: string; version: string }> {
    return this.get('/health')
  }

  async state(): Promise<HelixState> {
    return this.get('/api/state')
  }

  async screens(): Promise<{ screens: Array<{ id: string; title: string; actions: string[] }> }> {
    return this.get('/api/screens')
  }

  async navigate(screen: HelixScreenId): Promise<HelixState> {
    return this.post('/api/navigate', { screen })
  }

  async action(action: string): Promise<HelixState> {
    return this.post('/api/action', { action })
  }

  async tick(seconds: number): Promise<HelixState> {
    return this.post('/api/tick', { seconds })
  }

  private async get<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`)
    if (!res.ok) {
      throw new Error(`GET ${path} failed: ${res.status} ${await res.text()}`)
    }
    return res.json() as Promise<T>
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      throw new Error(`POST ${path} failed: ${res.status} ${await res.text()}`)
    }
    return res.json() as Promise<T>
  }
}

/** Pure helpers exercised in unit tests (no running binary). */
export function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function expectedActionsFor(screen: HelixScreenId): string[] {
  switch (screen) {
    case 'timer':
      return ['start', 'pause', 'resume', 'reset', 'skip', 'start_break', 'goto_sessions', 'goto_settings', 'goto_about']
    case 'sessions':
      return ['clear', 'goto_timer', 'goto_settings', 'goto_about']
    case 'settings':
      return [
        'theme_ember',
        'theme_frost',
        'theme_moss',
        'focus_plus',
        'focus_minus',
        'break_plus',
        'break_minus',
        'toggle_sound',
        'goto_timer',
        'goto_sessions',
        'goto_about',
      ]
    case 'about':
      return ['goto_timer', 'goto_sessions', 'goto_settings']
  }
}
