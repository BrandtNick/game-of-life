import {
  createGrid, createAges, step, randomize, setAge, getCell,
  type Grid,
} from "./grid.ts";
import { PATTERNS, stamp } from "./patterns.ts";
import { renderFrame, enterAltScreen, exitAltScreen } from "./render.ts";
import { startInput, type Key } from "./input.ts";

const WIDTH = 80;
const HEIGHT = 40;
const TICK_MS = 100;
const DENSITY = 0.2;

type State = {
  grid: Grid;
  ages: Uint8Array;
  generation: number;
  running: boolean;
  cursor: { x: number; y: number };
  blinkPhase: boolean;
};

const initialState = (): State => ({
  grid: createGrid(WIDTH, HEIGHT),
  ages: createAges(WIDTH, HEIGHT),
  generation: 0,
  running: true,
  cursor: { x: Math.floor(WIDTH / 2), y: Math.floor(HEIGHT / 2) },
  blinkPhase: false,
});

const draw = (s: State): void => {
  process.stdout.write(
    "\x1b[H" + renderFrame(s.grid, s.ages, s.generation, s.running, s.cursor, s.blinkPhase),
  );
};

/** Pure transforms — each returns a new State (cells/ages are copied by step). */
const toggleRunning = (s: State): State => ({ ...s, running: !s.running });

const advance = (s: State): State => {
  const r = step(s.grid, s.ages);
  return { ...s, grid: r.grid, ages: r.ages, generation: s.generation + 1 };
};

const moveCursor = (dx: number, dy: number) => (s: State): State => ({
  ...s,
  cursor: {
    x: (s.cursor.x + dx + WIDTH) % WIDTH,
    y: (s.cursor.y + dy + HEIGHT) % HEIGHT,
  },
});

const toggleCell = (s: State): State => {
  const { x, y } = s.cursor;
  const ages = s.ages.slice();
  setAge(ages, s.grid, x, y, getCell(s.grid, x, y) === 1 ? 0 : 1);
  return { ...s, ages };
};

const stampPattern = (name: keyof typeof PATTERNS) => (s: State): State => {
  const { x, y } = s.cursor;
  const grid = { ...s.grid, cells: s.grid.cells.slice() };
  const ages = s.ages.slice();
  ages.fill(0);
  stamp(grid, PATTERNS[name]!, x, y);
  return { ...s, grid, ages };
};

const randomizeGrid = (s: State): State => {
  const grid = { ...s.grid, cells: s.grid.cells.slice() };
  randomize(grid, DENSITY);
  const ages = new Uint8Array(grid.cells.length).fill(1);
  return { ...s, grid, ages, generation: 0 };
};

const clearGrid = (s: State): State => ({
  ...initialState(),
  running: s.running,
  blinkPhase: s.blinkPhase,
});

const actions: Record<Key["name"], (s: State) => State> = {
  space: toggleRunning,
  n: (s) => (s.running ? s : advance(s)),
  c: clearGrid,
  r: randomizeGrid,
  g: stampPattern("glider"),
  p: stampPattern("pulsar"),
  b: stampPattern("gun"),
  q: () => { stop(); return state; },
  up: moveCursor(0, -1),
  down: moveCursor(0, 1),
  left: moveCursor(-1, 0),
  right: moveCursor(1, 0),
  enter: toggleCell,
  unknown: (s) => s,
};

let state: State = initialState();
let timer: ReturnType<typeof setInterval>;
let stopInput: () => void;

const handleKey = (k: Key): void => {
  state = actions[k.name](state);
  draw(state);
};

const stop = (): void => {
  clearInterval(timer);
  stopInput();
  process.stdout.write(exitAltScreen());
  process.exit(0);
};

process.stdout.write(enterAltScreen());
state = randomizeGrid(state);

const shot = process.argv.includes("--shot");
if (shot) {
  // Screenshot mode: step a few generations, write one frame, exit.
  for (let i = 0; i < 12; i++) state = advance(state);
  process.stdout.write(renderFrame(state.grid, state.ages, state.generation, state.running, state.cursor, true));
  process.exit(0);
}

timer = setInterval(() => {
  state = { ...state, blinkPhase: !state.blinkPhase };
  if (state.running) state = advance(state);
  draw(state);
}, TICK_MS);

stopInput = startInput(handleKey);
process.on("SIGINT", stop);
draw(state);