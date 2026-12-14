import { Given, Then, When } from '@cucumber/cucumber'
import assert from 'node:assert/strict'
import type { HelixWorld, ScreenName } from '../../support/world.js'

Given('the Helix desktop app is running', async function (this: HelixWorld) {
  await this.startDesktopApp()
  const state = await this.state()
  assert.ok(state.version, 'expected desktop app version in state')
})

Given('I am on the {string} screen', async function (this: HelixWorld, screen: string) {
  const state = await this.navigate(screen as ScreenName)
  assert.equal(state.screen.id, this.screenId(screen as ScreenName))
})

When('I open the {string} screen', async function (this: HelixWorld, screen: string) {
  await this.navigate(screen as ScreenName)
})

When('I press {string}', async function (this: HelixWorld, label: string) {
  await this.press(label)
})

When('I wait {int} seconds on the timer', async function (this: HelixWorld, seconds: number) {
  await this.tick(seconds)
})

When('I decrease focus length to {int} minutes', async function (this: HelixWorld, minutes: number) {
  await this.navigate('Settings')
  let state = await this.state()
  while (state.settings.focusMinutes > minutes) {
    state = await this.press('Decrease focus')
  }
  assert.equal(state.settings.focusMinutes, minutes)
})

Then('the current screen should be {string}', async function (this: HelixWorld, screen: string) {
  const state = await this.state()
  assert.equal(state.screen.id, this.screenId(screen as ScreenName))
  assert.ok(state.screen.title.length > 0)
})

Then('the screen title should be {string}', async function (this: HelixWorld, title: string) {
  const state = await this.state()
  assert.equal(state.screen.title, title)
})

Then('the timer phase should be {string}', async function (this: HelixWorld, phase: string) {
  const state = await this.state()
  assert.equal(state.timer.phase, phase)
})

Then('the timer should be running', async function (this: HelixWorld) {
  const state = await this.state()
  assert.equal(state.timer.running, true)
})

Then('the timer should not be running', async function (this: HelixWorld) {
  const state = await this.state()
  assert.equal(state.timer.running, false)
})

Then('the theme should be {string}', async function (this: HelixWorld, theme: string) {
  const state = await this.state()
  assert.equal(state.settings.theme, theme)
})

Then('focus length should be {int} minutes', async function (this: HelixWorld, minutes: number) {
  const state = await this.state()
  assert.equal(state.settings.focusMinutes, minutes)
})

Then('session history should have at least {int} entry', async function (this: HelixWorld, count: number) {
  const state = await this.state()
  assert.ok(state.sessions.count >= count, `expected >= ${count} sessions, got ${state.sessions.count}`)
})

Then('session history should have at least {int} entries', async function (this: HelixWorld, count: number) {
  const state = await this.state()
  assert.ok(state.sessions.count >= count, `expected >= ${count} sessions, got ${state.sessions.count}`)
})

Then('the latest session should be completed', async function (this: HelixWorld) {
  const state = await this.state()
  assert.ok(state.sessions.items[0], 'expected a session row')
  assert.equal(state.sessions.items[0].completed, true)
})

Then('the app version should match {string}', async function (this: HelixWorld, pattern: string) {
  const state = await this.state()
  assert.match(state.version, new RegExp(pattern))
})
