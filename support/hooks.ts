import { AfterAll, Before, BeforeAll, setDefaultTimeout } from '@cucumber/cucumber'
import { ensureDesktopApp, stopDesktopApp } from './desktopApp.js'
import { HELIX_PORT, type HelixWorld } from './world.js'

setDefaultTimeout(60_000)

// A failure here ends the run before any scenario can send an action.
BeforeAll(async function () {
  await ensureDesktopApp(HELIX_PORT)
})

Before(async function (this: HelixWorld) {
  await this.startDesktopApp()

  // Known desktop defaults so scenarios don't leak state across the shared process.
  await this.navigate('Settings')
  await this.press('Ember')
  let state = await this.state()
  while (state.settings.focusMinutes < 25) {
    state = await this.press('Increase focus')
  }
  while (state.settings.focusMinutes > 25) {
    state = await this.press('Decrease focus')
  }

  await this.navigate('Sessions')
  state = await this.state()
  if (state.sessions.count > 0) {
    await this.press('Clear history')
  }

  await this.navigate('Timer')
  state = await this.state()
  if (state.timer.phase !== 'idle') {
    await this.press('Reset')
  }
})

AfterAll(async function () {
  await stopDesktopApp()
})
