import type { Grid } from "./grid.ts";
import { population } from "./grid.ts";

/**
 * TVA (Time Variance Authority) theme — black-and-gold, dithered.
 *
 * - Alive cells: `▓` dither, gold -> orange -> red as they age.
 * - Dead cells: dim `·` on near-black.
 * - Grid: box borders in muted gold, vignette fade at the edges.
 * - Status strip: gold `gen`/`pop` labels, `▶ MONITORING` / `❚❚ PAUSED`,
 *   dimmed key hints.
 */

const ALIVE = "▓";
const DEAD = "·";

/** Age color ramp: gold -> orange -> red, quantized to 32 steps. */
const AGE_STEPS = 32;
const RAMP: readonly [number, number, number][] = [
  [0xff, 0xd7, 0x00], // gold
  [0xff, 0x8c, 0x00], // orange
  [0xdc, 0x26, 0x26], // red
];

/** Vignette: cells within this many cells of an edge fade toward black. */
const VIGNETTE_EDGE = 6;

const rgb = (r: number, g: number, b: number): string =>
  `\x1b[38;2;${r};${g};${b}m`;

/** Blend two RGB colors by t (0..1). */
const lerp = (a: readonly [number, number, number], b: readonly [number, number, number], t: number): [number, number, number] => [
  Math.round(a[0]! + (b[0]! - a[0]!) * t),
  Math.round(a[1]! + (b[1]! - a[1]!) * t),
  Math.round(a[2]! + (b[2]! - a[2]!) * t),
];

/** Age color at a given age (0..AGE_STEPS). */
const ageRGB = (age: number): [number, number, number] => {
  const t = Math.min(age, AGE_STEPS) / AGE_STEPS;
  const seg = t * (RAMP.length - 1);
  const i = Math.min(Math.floor(seg), RAMP.length - 2);
  return lerp(RAMP[i]!, RAMP[i + 1]!, seg - i);
};

/** Vignette dim factor for a cell at distance d from the nearest edge. */
const dimAt = (d: number): number =>
  d >= VIGNETTE_EDGE ? 1 : 0.45 + 0.55 * (d / VIGNETTE_EDGE);

const DEAD_RGB: readonly [number, number, number] = [90, 80, 50];

/** Distance from the nearest edge, clamped to [0, VIGNETTE_EDGE]. */
const vignetteStep = (x: number, y: number, w: number, h: number): number =>
  Math.min(x, y, w - 1 - x, h - 1 - y, VIGNETTE_EDGE);

/** Precomputed color tables: [age][vignette step] and [vignette step]. */
const ALIVE_TABLE: string[][] = Array.from({ length: AGE_STEPS + 1 }, (_, age) =>
  Array.from({ length: VIGNETTE_EDGE + 1 }, (_, v) => {
    const [r, g, b] = ageRGB(age);
    const d = dimAt(v);
    return rgb(Math.round(r * d), Math.round(g * d), Math.round(b * d));
  }),
);

const DEAD_TABLE: string[] = Array.from({ length: VIGNETTE_EDGE + 1 }, (_, v) => {
  const d = dimAt(v) * 1.2; // dead cells fade a touch less
  const [r, g, b] = DEAD_RGB;
  return rgb(Math.min(255, Math.round(r * d)), Math.min(255, Math.round(g * d)), Math.min(255, Math.round(b * d)));
});

const RESET = "\x1b[0m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const GOLD = rgb(255, 215, 0);
const BORDER = rgb(160, 128, 40);
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";

const statusStrip = (g: Grid, generation: number, running: boolean): string => {
  const state = running
    ? `${GREEN}▶ MONITORING${RESET}`
    : `${RED}❚❚ PAUSED${RESET}`;
  const hint = `${DIM}arrows=move · enter=toggle${RESET}`;
  return `${BORDER}║${RESET} ${GOLD}gen ${BOLD}${generation}${RESET}  ${GOLD}pop ${BOLD}${population(g)}${RESET}  ${state}  ${hint} ${BORDER}║${RESET}`;
};

/** Build one frame: box, dithered cells, status strip. */
export const renderFrame = (
  g: Grid,
  ages: Uint8Array,
  generation: number,
  running: boolean,
  cursor: { x: number; y: number } | null,
  cursorVisible: boolean,
): string => {
  const w = g.width;
  const boxTop = BORDER + "╔" + "═".repeat(w) + "╗" + RESET;
  const boxBottom = BORDER + "╚" + "═".repeat(w) + "╝" + RESET;

  const rows = Array.from({ length: g.height }, (_, y) => {
    const cells = Array.from({ length: w }, (_, x) => {
      const i = y * w + x;
      const alive = g.cells[i] === 1;
      const atCursor = cursor !== null && cursor.x === x && cursor.y === y;
      const v = vignetteStep(x, y, w, g.height);
      if (alive) {
        const color = ALIVE_TABLE[Math.min(ages[i] ?? 0, AGE_STEPS)]![v]!;
        return atCursor ? `${color}${BOLD}${ALIVE}${RESET}` : `${color}${ALIVE}${RESET}`;
      }
      if (atCursor && cursorVisible) return `\x1b[7;93m${DEAD}${RESET}`;
      return DEAD_TABLE[v]! + DEAD + RESET;
    });
    return BORDER + "║" + RESET + cells.join("") + BORDER + "║" + RESET;
  });

  const hints =
    `${BORDER}║${RESET} ${DIM}space=pause  n=step  r=random  c=clear  ` +
    `g/p/b=stamp  q=quit${RESET} ${BORDER}║${RESET}`;

  return [boxTop, ...rows, boxBottom, statusStrip(g, generation, running), hints, ""].join("\n");
};

export const enterAltScreen = (): string =>
  "\x1b[2J\x1b[H\x1b[?25l"; // clear, home, hide cursor

export const exitAltScreen = (): string =>
  "\x1b[2J\x1b[H\x1b[?25h"; // clear, home, show cursor