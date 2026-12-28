import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import net from 'node:net'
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

/** True when anything, Helix or not, accepts connections on the port. */
function portInUse(port: number): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: '127.0.0.1', port })
    socket.setTimeout(2000)
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('timeout', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ECONNREFUSED') resolve(false)
      else reject(err)
    })
  })
}

function hasExited(child: ChildProcess): boolean {
  return child.exitCode !== null || child.signalCode !== null
}

export async function ensureDesktopApp(port: number): Promise<void> {
  if (proc && !hasExited(proc) && startedPort === port) return

  await stopDesktopApp()

  // Scenarios clear history and change settings, so never drive an app this suite did not start.
  if (await portInUse(port)) {
    throw new Error(
      `Port ${port} is already in use. Close any Helix running with --api, or set HELIX_PORT to a free port.`,
    )
  }

  const bin = resolveHelixBinary()
  const child = spawn(bin, ['--headless', '--api', '--port', String(port)], {
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  proc = child
  startedPort = port
  let output = ''
  let failure: string | undefined
  child.stdout?.resume()
  child.stderr?.on('data', (chunk) => {
    output += chunk
    process.stderr.write(`[helix] ${chunk}`)
  })
  child.on('error', (err) => {
    failure = `could not start: ${err.message}`
  })
  // 'close' fires after stderr is drained, so the error includes all of the output.
  child.on('close', (code, signal) => {
    failure ??= `exited early (${signal ?? `code ${code}`})`
    if (proc === child) {
      proc = undefined
      startedPort = undefined
    }
  })

  let lastError: unknown
  for (let i = 0; i < 50 && !failure; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`)
      if (res.ok) {
        const body = (await res.json()) as { ok?: boolean }
        if (body.ok && !failure && !hasExited(child)) return
      }
    } catch (err) {
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  if (failure) throw new Error(`Helix desktop app ${failure}\n${output}`.trim())
  await stopDesktopApp()
  throw new Error(`Helix desktop app did not become ready: ${String(lastError)}`)
}

export async function stopDesktopApp(): Promise<void> {
  const child = proc
  proc = undefined
  startedPort = undefined
  if (!child || child.pid === undefined || hasExited(child)) return

  const exited = new Promise<void>((resolve) => child.once('exit', () => resolve()))
  child.kill('SIGTERM')
  const force = setTimeout(() => child.kill('SIGKILL'), 2000)
  await exited
  clearTimeout(force)
}
