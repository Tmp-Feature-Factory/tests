import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'

let proc: ChildProcess | undefined
let startedPort: number | undefined

export function resolveHelixBinary(): string {
  if (process.env.HELIX_BIN) {
    return path.resolve(process.cwd(), process.env.HELIX_BIN)
  }
  const candidates = [
    path.resolve(process.cwd(), '../core/build-gui/Helix.app/Contents/MacOS/Helix'),
    path.resolve(process.cwd(), '../core/build/Helix.app/Contents/MacOS/Helix'),
    path.resolve(process.cwd(), '../core/build-gui/helix.app/Contents/MacOS/helix'),
    path.resolve(process.cwd(), '../core/build/helix.app/Contents/MacOS/helix'),
    path.resolve(process.cwd(), '../core/build-gui/helix'),
    path.resolve(process.cwd(), '../core/build/helix'),
    path.resolve(process.cwd(), '../core/build-gui/Release/Helix.exe'),
    path.resolve(process.cwd(), '../core/build/Release/Helix.exe'),
    path.resolve(process.cwd(), 'bin/helix'),
    path.resolve(process.cwd(), 'bin/Helix.exe'),
  ]
  const found = candidates.find((p) => existsSync(p))
  if (!found) {
    throw new Error(
      `Helix desktop binary not found. Build core with -DHELIX_BUILD_GUI=ON, or set HELIX_BIN.\nLooked in:\n- ${candidates.join('\n- ')}`,
    )
  }
  return found
}

export async function ensureDesktopApp(port: number): Promise<void> {
  if (proc && !proc.killed && startedPort === port) return

  await stopDesktopApp()

  const bin = resolveHelixBinary()
  const child = spawn(bin, ['--headless', '--api', '--port', String(port)], {
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  proc = child
  startedPort = port
  child.stderr?.on('data', (chunk) => process.stderr.write(`[helix] ${chunk}`))
  child.on('exit', () => {
    if (proc === child) {
      proc = undefined
      startedPort = undefined
    }
  })

  let lastError: unknown
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`)
      if (res.ok) {
        const body = (await res.json()) as { ok?: boolean }
        if (body.ok) return
      }
    } catch (err) {
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Helix desktop app did not become ready: ${String(lastError)}`)
}

export async function stopDesktopApp(): Promise<void> {
  if (!proc || proc.killed) {
    proc = undefined
    startedPort = undefined
    return
  }
  const child = proc
  child.kill('SIGTERM')
  await new Promise((r) => setTimeout(r, 200))
  if (child && !child.killed) child.kill('SIGKILL')
  if (proc === child) {
    proc = undefined
    startedPort = undefined
  }
}
