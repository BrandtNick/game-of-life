import type { Grid } from "./grid.ts";
import { setCell } from "./grid.ts";

export type Pattern = { name: string; cells: [number, number][] };

const GLIDER: [number, number][] = [
  [1, 0], [2, 1], [0, 2], [1, 2], [2, 2],
];

/** One arm of the period-3 pulsar, mirrored across both axes. */
const PULSAR: [number, number][] = (() => {
  const arm: [number, number][] = [
    [2, 0], [3, 0], [4, 0],
    [0, 2], [0, 3], [0, 4],
    [2, 5], [3, 5], [4, 5],
    [5, 2], [5, 3], [5, 4],
  ];
  const size = 7; // quadrant is 7x7; full pattern is 13x13
  const mirror = (x: number, y: number): [number, number][] => [
    [x, y],
    [x, size - 1 - y],
    [size - 1 - x, y],
    [size - 1 - x, size - 1 - y],
  ];
  const cells = arm.flatMap(([x, y]) => mirror(x, y));
  return [...new Set(cells.map(([x, y]) => `${x},${y}`))].map(
    (s) => s.split(",").map(Number) as [number, number],
  );
})();

const GOSPER_GUN: [number, number][] = [
  // left block
  [0, 4], [0, 5], [1, 4], [1, 5],
  // left boat
  [10, 4], [10, 5], [10, 6], [11, 3], [11, 7], [12, 2], [12, 8],
  [13, 2], [13, 8], [14, 5],
  // right boat
  [15, 3], [15, 7], [16, 4], [16, 5], [16, 6], [17, 5],
  // right block
  [20, 2], [20, 3], [20, 4], [21, 2], [21, 3], [21, 4],
  [22, 1], [22, 5], [24, 0], [24, 1], [24, 5], [24, 6],
  // right tail block
  [34, 2], [34, 3], [35, 2], [35, 3],
];

export const PATTERNS: Record<string, Pattern> = {
  glider: { name: "Glider", cells: GLIDER },
  pulsar: { name: "Pulsar", cells: PULSAR },
  gun: { name: "Gosper glider gun", cells: GOSPER_GUN },
};

/** Stamp a pattern at (x, y), clamping offsets that fall outside the grid. */
export const stamp = (g: Grid, pattern: Pattern, x: number, y: number): void => {
  pattern.cells
    .map(([dx, dy]) => [x + dx, y + dy] as const)
    .filter(([nx, ny]) => nx >= 0 && nx < g.width && ny >= 0 && ny < g.height)
    .forEach(([nx, ny]) => setCell(g, nx, ny, 1));
};