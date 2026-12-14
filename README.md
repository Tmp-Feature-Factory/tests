# Helix Tests

End-to-end coverage for **[Helix Core](https://github.com/Tmp-Feature-Factory/core)** desktop screens.

These tests drive the production HTTP control plane that ships with the Helix binary (`helix --headless`), so they exercise the same screen navigator, actions, and state machine as the native macOS / Windows / Linux UI.

## What is covered

| Suite | Path | Purpose |
|-------|------|---------|
| Contract | `src/*.test.ts` | Screen action catalog + UI formatting helpers |
| E2E | `e2e/screens.test.ts` | Live navigation, timer flow, settings, sessions, about |

## Screens under test

1. **Timer** — start / pause / resume / reset focus
2. **Settings** — theme + duration controls
3. **Sessions** — history after a completed focus block
4. **About** — version identity

## Local run

```bash
# from ff-playground/tests — expects ../core/build/helix
npm install
npm test                 # contract tests (no binary)
npm run test:e2e         # starts Helix headless on :7420
```

Override binary / port:

```bash
HELIX_BIN=/path/to/helix HELIX_PORT=7421 npm run test:e2e
```

## CI

GitHub Actions builds `Tmp-Feature-Factory/core` headless, then runs both suites.
