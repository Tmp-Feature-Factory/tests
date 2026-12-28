# Helix Tests

Gherkin (Cucumber) end-to-end tests for the **Helix** native desktop screens shipped by [`core`](https://github.com/Tmp-Feature-Factory/core).

Scenarios describe real desktop UI flows (Timer, Sessions, Settings, About). Steps launch the compiled Helix desktop binary and drive the same screen controller the window uses (local automation port).

## Features

| Feature file | Desktop coverage |
|--------------|------------------|
| `features/timer_screen.feature` | Start / pause / resume / reset |
| `features/settings_screen.feature` | Theme + focus length + nav |
| `features/sessions_screen.feature` | Completed focus appears in history |
| `features/about_and_navigation.feature` | Screen titles + version |

## Run

```bash
# build the desktop app first
cmake -S ../core -B ../core/build -DHELIX_BUILD_GUI=ON -DHELIX_BUILD_TESTS=OFF
cmake --build ../core/build -j

npm install
npm test
```

```bash
HELIX_BIN=/path/to/helix HELIX_PORT=7420 npm test
```

The suite starts its own Helix with `--headless --api` (no display required), locally and on CI. It never uses a Helix that is already running, because scenarios change settings and clear the session history.

If you see `Port 7420 is already in use`, close any Helix running with `--api`, or set `HELIX_PORT` to a free port.
