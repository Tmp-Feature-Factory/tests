import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { expectedActionsFor, HelixClient, type HelixScreenId } from '../src/helixClient'

const PORT = Number(process.env.HELIX_PORT ?? 7420)
const BASE = `http://127.0.0.1:${PORT}`

function resolveHelixBinary(): string {
  if (process.env.HELIX_BIN) return process.env.HELIX_BIN
  const candidates = [
    path.resolve(process.cwd(), '../core/build/helix'),
    path.resolve(process.cwd(), '../core/build/Release/helix.exe'),
    path.resolve(process.cwd(), 'bin/helix'),
    path.resolve(process.cwd(), 'bin/helix.exe'),
  ]
  const found = candidates.find((p) => existsSync(p))
  if (!found) {
    throw new Error(
      `Helix binary not found. Set HELIX_BIN or build ../core (looked in: ${candidates.join(', ')})`,
    )
  }
  return found
}

async function waitForHealth(client: HelixClient, attempts = 40): Promise<void> {
  let lastError: unknown
  for (let i = 0; i < attempts; i++) {
    try {
      const health = await client.health()
      if (health.ok) return
    } catch (err) {
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Helix API did not become healthy: ${String(lastError)}`)
}

describe('Helix desktop screens (e2e)', () => {
  let proc: ChildProcessWithoutNullStreams | undefined
  const client = new HelixClient(BASE)

  beforeAll(async () => {
    const bin = resolveHelixBinary()
    proc = spawn(bin, ['--headless', '--port', String(PORT)], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    proc.stderr.on('data', (chunk) => {
      process.stderr.write(`[helix] ${chunk}`)
    })
    await waitForHealth(client)
  })

  afterAll(async () => {
    if (!proc || proc.killed) return
    proc.kill('SIGTERM')
    await new Promise((r) => setTimeout(r, 300))
    if (!proc.killed) proc.kill('SIGKILL')
  })

  it('exposes health and version', async () => {
    const health = await client.health()
    expect(health.ok).toBe(true)
    expect(health.service).toBe('helix')
    expect(health.version).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('lists all four production screens', async () => {
    const { screens } = await client.screens()
    expect(screens.map((s) => s.id)).toEqual(['timer', 'sessions', 'settings', 'about'])
    for (const screen of screens) {
      expect(screen.title.length).toBeGreaterThan(0)
      expect(screen.actions).toEqual(expectedActionsFor(screen.id as HelixScreenId))
    }
  })

  it('navigates Timer → Settings → Sessions → About → Timer', async () => {
    const flow: HelixScreenId[] = ['timer', 'settings', 'sessions', 'about', 'timer']
    for (const screen of flow) {
      const state = await client.navigate(screen)
      expect(state.screen.id).toBe(screen)
      expect(state.screen.title.length).toBeGreaterThan(0)
    }
  })

  it('starts a focus session from the Timer screen', async () => {
    await client.navigate('timer')
    let state = await client.action('start')
    expect(state.timer.phase).toBe('focus')
    expect(state.timer.running).toBe(true)
    expect(state.timer.remainingSeconds).toBe(25 * 60)

    state = await client.action('pause')
    expect(state.timer.phase).toBe('paused')
    expect(state.timer.running).toBe(false)

    state = await client.action('resume')
    expect(state.timer.phase).toBe('focus')
    expect(state.timer.running).toBe(true)

    state = await client.action('reset')
    expect(state.timer.phase).toBe('idle')
  })

  it('changes theme and focus length on Settings screen', async () => {
    await client.navigate('settings')
    let state = await client.action('theme_frost')
    expect(state.settings.theme).toBe('frost')
    expect(state.screen.id).toBe('settings')

    const before = state.settings.focusMinutes
    state = await client.action('focus_plus')
    expect(state.settings.focusMinutes).toBe(before + 1)

    state = await client.action('toggle_sound')
    expect(typeof state.settings.soundEnabled).toBe('boolean')
  })

  it('completes a short focus and shows it on Sessions', async () => {
    // Shrink focus via settings actions then complete via tick
    await client.navigate('settings')
    let state = await client.state()
    while (state.settings.focusMinutes > 1) {
      state = await client.action('focus_minus')
    }

    await client.navigate('timer')
    state = await client.action('start')
    expect(state.timer.remainingSeconds).toBe(60)

    state = await client.tick(60)
    expect(state.timer.phase).toBe('idle')
    expect(state.sessions.count).toBeGreaterThanOrEqual(1)

    state = await client.navigate('sessions')
    expect(state.screen.title).toBe('Session History')
    expect(state.sessions.items[0]?.completed).toBe(true)
  })

  it('About screen shows product identity', async () => {
    const state = await client.navigate('about')
    expect(state.screen.id).toBe('about')
    expect(state.screen.title).toBe('About Helix')
    expect(state.version).toMatch(/^\d+\.\d+\.\d+$/)
  })
})
