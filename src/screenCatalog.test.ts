import { describe, expect, it } from 'vitest'
import { expectedActionsFor, formatMmSs } from './helixClient'

describe('screen catalog contract', () => {
  it('defines actions for every Helix screen', () => {
    for (const screen of ['timer', 'sessions', 'settings', 'about'] as const) {
      const actions = expectedActionsFor(screen)
      expect(actions.length).toBeGreaterThan(0)
      expect(actions.every((a) => typeof a === 'string' && a.length > 0)).toBe(true)
    }
  })

  it('timer screen can start and navigate', () => {
    const actions = expectedActionsFor('timer')
    expect(actions).toContain('start')
    expect(actions).toContain('goto_settings')
  })

  it('formats countdown like the desktop UI', () => {
    expect(formatMmSs(0)).toBe('00:00')
    expect(formatMmSs(25 * 60)).toBe('25:00')
    expect(formatMmSs(90)).toBe('01:30')
  })
})
