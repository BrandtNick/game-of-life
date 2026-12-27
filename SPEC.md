# Game of Life — TypeScript Specification

**Version:** 1.0 · **Date:** 2026-12-27 · **Status:** Approved
**Target:** Terminal app — Node.js + TypeScript, rendered with ANSI escape codes.

---

## 1. Overview

Conway's Game of Life running in the terminal. A toroidal grid is rendered as a
frame of characters. Cells are toggled with a cursor, patterns can be stamped,
and generations advance on a timer or manually.

Zero runtime dependencies. Dev dependencies: `typescript`, `tsx` (dev runner),
`@types/node`. Tests use the built-in `node:test` runner.

---

## 2. Rules (Conway, B3/S23)

Each cell has 8 neighbors (horizontally/vertically adjacent + diagonals).
The grid **wraps toroidally** — the left edge touches the right, top touches bottom.

| Live cell | 2 or 3 live neighbors | survives |
| Dead cell  | exactly 3 live neighbors | becomes alive |
| Live cell  | otherwise (0–1 or 4+) | dies (under/overpopulation) |
| Dead cell  | otherwise | stays dead |

All births/deaths are computed **simultaneously** from the current generation
(copy-then-write; never mutate in place while counting).

---

## 3. Grid

- Default size: **80 × 40** (cols × rows).
- Coordinates: `x` (column, 0..width-1), `y` (row, 0..height-1).
- Neighbor lookup wraps with modulo: `nx = (x + dx + width) % width`.
- Representation: flat `Uint8Array` of length `width * height`, index
  `y * width + x`. 0 = dead, 1 = alive.

### Public API (`grid.ts`)

```ts
type Grid = { width: number; height: number; cells: Uint8Array };

createGrid(width: number, height: number): Grid
getCell(g: Grid, x: number, y: number): 0 | 1
setCell(g: Grid, x: number, y: number, v: 0 | 1): void
countNeighbors(g: Grid, x: number, y: number): number
step(g: Grid): Grid              // pure: returns a new Grid
randomize(g: Grid, density: number): Grid  // mutates in place, returns same ref
```

---

## 4. Patterns

Stamped at a grid position as a list of `[dx, dy]` offsets (relative to the
stamp point, clamped to grid bounds, wrapped if partially off-edge is allowed —
**clamp**, not wrap).

Built-in patterns:

| Key | Pattern | Cells |
|-----|---------|-------|
| `g` | Glider | 5 |
| `p` | Pulsar (period 3) | 48 |
| `b` | Gosper glider gun | 36 |
| `r` | Randomize (density 0.2) | — |

---

## 5. Terminal rendering (`render.ts`)

- Frame per generation: top border `╔═╗`-style box, interior cells rendered as
  `█` (alive) / `·` (dead), bottom border, then a status line:
  `gen N · pop P · [running/paused] · keys: space step/rnd/pulsar/gun/clear/q`.
- Cursor (when enabled) rendered by reversing the cell character (`\x1b[7m`).
- Double-buffered writes: build the full frame string, emit with a single
  `process.stdout.write`. Cursor home (`\x1b[H`) each frame to avoid flicker.
- Alternate rows use a half-block trick? **No — v1 uses one char per cell**,
  1:1 aspect. Keep it simple.
- Clear screen on startup; restore on exit (`\x1b[2J\x1b[H` … `\x1b[?25h` show
  cursor / `\x1b[?25l` hide cursor while running).

---

## 6. Input & controls

Raw mode (`process.stdin.setRawMode(true)`), keypress handling:

| Key | Action |
|-----|--------|
| `space` | Pause / resume the timer |
| `n` | Single step (when paused) |
| `c` | Clear grid (keep running state) |
| `r` | Randomize in place (density 0.2) |
| `g` / `p` / `b` | Stamp glider / pulsar / glider gun at cursor |
| `←↑↓→` | Move cursor |
| `enter` | Toggle cell at cursor |
| `q` / `Ctrl-C` | Quit, restore terminal |

- Tick interval: **100 ms** (10 gen/s), fixed. No speed control in v1.
- While paused, keys still work and a render happens after each key.

---

## 7. Project layout

```
gameoflife/
├── SPEC.md
├── package.json        # scripts: start (tsx src/app.ts), test (node:test)
├── tsconfig.json       # strict, ES2022, NodeNext
└── src/
    ├── grid.ts         # pure logic, no I/O
    ├── patterns.ts     # pattern cell offsets
    ├── render.ts       # frame → string, ANSI
    ├── input.ts        # raw-mode key reader → key events
    ├── app.ts          # loop wiring: timer, keys, render
    └── grid.test.ts    # node:test unit tests for grid.ts + step rules
```

---

## 8. Tests

Unit tests on `grid.ts` (no terminal needed):

1. `step` on a block (2×2) → unchanged.
2. Blinker (3 in a row) → vertical.
3. Dead cell with 3 neighbors → born.
4. Live cell with 4 neighbors → dies (overpopulation).
5. Torus wrap: blinker placed across the right edge wraps correctly.
6. `randomize` density ≈ 0.2 within tolerance on a large grid.

---

## 9. Out of scope (v1)

- Adjustable grid size, zoom, color, speed slider.
- Mouse support.
- Save/load grids to files.
- Browser/canvas variant.
