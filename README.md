# Game of Life

Conway's Game of Life in the terminal — a toroidal 80×40 grid rendered with
ANSI escape codes, cell-age heat coloring, and pattern stamping. Zero runtime
dependencies.

![Game of Life running in the terminal](assets/screenshot.png)

> This is a test of **Qwen 4** (model id `AtomicChat/Qwen4-35B-A3B-Uncensored-AD-IQ4_XS`)
> driving Claude Code.

## Run

```sh
npm install
npm start
```

Requires Node.js with [tsx](https://github.com/privatenumber/tsx) support (dev
dependency). The grid starts randomized at 20% density and steps every 100 ms.

## Keys

| Key | Action |
| --- | --- |
| Arrow keys | Move the cursor |
| `Enter` | Toggle the cell under the cursor |
| `Space` | Pause / resume |
| `n` | Step one generation (while paused) |
| `r` | Randomize the grid |
| `c` | Clear the grid |
| `g` | Stamp a glider |
| `p` | Stamp a pulsar |
| `b` | Stamp a Gosper glider gun |
| `q` / `Ctrl-C` | Quit |

## Rules

Standard Conway, B3/S23: a live cell survives with 2 or 3 live neighbors, a
dead cell is born with exactly 3, everything else dies. The grid wraps
toroidally, and all births and deaths are computed simultaneously.

Cell color reflects age — brighter cells are older; the cursor blinks.

## Tests

```sh
npm test
```

11 tests on the grid engine (`node:test`): neighbor counting with toroidal
wrap, step semantics, and age tracking.

## Layout

- `src/grid.ts` — grid engine (flat `Uint8Array`, pure step/copy)
- `src/patterns.ts` — glider, pulsar, Gosper glider gun
- `src/render.ts` — ANSI frame rendering
- `src/input.ts` — raw-mode key reader
- `src/app.ts` — entry point, state, and key bindings
- `SPEC.md` — full specification