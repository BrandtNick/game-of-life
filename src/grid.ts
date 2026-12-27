export type Grid = {
  width: number;
  height: number;
  cells: Uint8Array;
};

export type StepResult = {
  grid: Grid;
  /** Ages of the new generation: +1 if alive before and alive now, else 0. */
  ages: Uint8Array;
};

/** Neighbor offsets, excluding the center cell. */
const OFFSETS: readonly [number, number][] = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
];

export const createGrid = (width: number, height: number): Grid => ({
  width,
  height,
  cells: new Uint8Array(width * height),
});

/** Age per cell: how many generations it has been continuously alive. */
export const createAges = (width: number, height: number): Uint8Array =>
  new Uint8Array(width * height);

const idx = (g: Grid, x: number, y: number): number => y * g.width + x;

export const getCell = (g: Grid, x: number, y: number): 0 | 1 =>
  g.cells[idx(g, x, y)] as 0 | 1;

export const setCell = (g: Grid, x: number, y: number, v: 0 | 1): void => {
  g.cells[idx(g, x, y)] = v;
};

export const countNeighbors = (g: Grid, x: number, y: number): number =>
  OFFSETS.reduce((n, [dx, dy]) => {
    const nx = (x + dx + g.width) % g.width;
    const ny = (y + dy + g.height) % g.height;
    return n + (g.cells[idx(g, nx, ny)] ?? 0);
  }, 0);

/** Set a cell and its age together (bypasses step). */
export const setAge = (ages: Uint8Array, g: Grid, x: number, y: number, v: 0 | 1): void => {
  g.cells[idx(g, x, y)] = v;
  ages[idx(g, x, y)] = v === 1 ? 1 : 0;
};

/** Pure step: computes the next generation and ages. */
export const step = (g: Grid, ages: Uint8Array): StepResult => {
  const next = new Uint8Array(g.cells.length);
  const nextAges = new Uint8Array(g.cells.length);
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      const i = idx(g, x, y);
      const n = countNeighbors(g, x, y);
      const alive = g.cells[i] === 1;
      const nowAlive = alive ? (n === 2 || n === 3) : n === 3;
      next[i] = nowAlive ? 1 : 0;
      nextAges[i] = nowAlive ? (alive ? Math.min((ages[i] ?? 0) + 1, 255) : 1) : 0;
    }
  }
  return { grid: { width: g.width, height: g.height, cells: next }, ages: nextAges };
};

/** Randomize in place. Returns the same reference. */
export const randomize = (g: Grid, density: number): Grid => {
  g.cells.fill(0);
  for (let i = 0; i < g.cells.length; i++) {
    if (Math.random() < density) g.cells[i] = 1;
  }
  return g;
};

export const population = (g: Grid): number =>
  g.cells.reduce((p, c) => p + c, 0);