import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGrid, getCell, setCell, countNeighbors, step, randomize, population,
  createAges, type Grid,
} from "./grid.ts";

/** Build a grid from a list of live cells. */
function fromCells(w: number, h: number, cells: [number, number][]): Grid {
  const g = createGrid(w, h);
  for (const [x, y] of cells) setCell(g, x, y, 1);
  return g;
}

function liveCells(g: Grid): string {
  const out: string[] = [];
  for (let y = 0; y < g.height; y++)
    for (let x = 0; x < g.width; x++)
      if (getCell(g, x, y) === 1) out.push(`${x},${y}`);
  return out.sort().join(" ");
}

test("block (still life) survives a step", () => {
  const g = fromCells(10, 10, [[2, 2], [3, 2], [2, 3], [3, 3]]);
  const next = step(g, createAges(10, 10)).grid;
  assert.equal(liveCells(next), "2,2 2,3 3,2 3,3");
});

test("blinker oscillates horizontal -> vertical", () => {
  const g = fromCells(10, 10, [[2, 5], [3, 5], [4, 5]]);
  const next = step(g, createAges(10, 10)).grid;
  assert.equal(liveCells(next), "3,4 3,5 3,6");
  assert.equal(liveCells(step(next, createAges(10, 10)).grid), "2,5 3,5 4,5");
});

test("dead cell with exactly 3 neighbors is born", () => {
  const g = fromCells(10, 10, [[4, 4], [5, 4], [4, 5]]); // L-shape around (5,5)
  const next = step(g, createAges(10, 10)).grid;
  assert.equal(getCell(next, 5, 5), 1);
});

test("live cell with 4 neighbors dies (overpopulation)", () => {
  const g = fromCells(10, 10, [
    [4, 4], [5, 4], [6, 4], [4, 5], [6, 5], [5, 6], // ring around (5,5)
  ]);
  const next = step(g, createAges(10, 10)).grid;
  assert.equal(getCell(next, 5, 5), 0);
});

test("blinker wraps across the right edge (torus)", () => {
  const g = fromCells(10, 10, [[8, 4], [9, 4], [0, 4]]);
  const next = step(g, createAges(10, 10)).grid;
  // Vertical blinker centered at (9,4): cells (9,3), (9,4), (9,5)
  assert.equal(liveCells(next), "9,3 9,4 9,5");
});

test("countNeighbors wraps at edges", () => {
  const g = fromCells(10, 10, [[0, 0], [1, 0], [9, 0], [9, 9]]);
  // Cell (0,0) neighbors: (9,9),(0,9),(1,9),(9,0),(9,1)... only (9,9),(9,0),(1,0)?
  // (1,0) is adjacent to (0,0). (9,0) is adjacent (wrap). (9,9),(0,9),(1,9) wrap vertically.
  // Live: (9,9) yes, (0,9) no, (1,9) no, (9,0) yes, (9,1) no => plus (1,0) adjacent => 3.
  assert.equal(countNeighbors(g, 0, 0), 3);
});

test("randomize density ~0.2 on a large grid", () => {
  const g = createGrid(200, 200);
  randomize(g, 0.2);
  const p = population(g);
  const ratio = p / (200 * 200);
  assert.ok(Math.abs(ratio - 0.2) < 0.02, `ratio ${ratio} too far from 0.2`);
});

test("step is pure — does not mutate the source grid", () => {
  const g = fromCells(10, 10, [[2, 2], [3, 2], [4, 2]]);
  const before = liveCells(g);
  step(g, createAges(10, 10));
  assert.equal(liveCells(g), before);
});

test("step is pure — does not mutate the source grid (blinker)", () => {
  const g = fromCells(10, 10, [[2, 5], [3, 5], [4, 5]]);
  const before = liveCells(g);
  step(g, createAges(10, 10));
  assert.equal(liveCells(g), before);
});

test("ages increment for survivors and reset for newborns", () => {
  // Block survives two steps; ages should be 1 then 2.
  const g = fromCells(10, 10, [[2, 2], [3, 2], [2, 3], [3, 3]]);
  const ages = new Uint8Array(100); // all zero
  const r1 = step(g, ages);
  assert.equal(r1.ages[2 * 10 + 2], 1); // block cell alive, was age 0 -> 1
  const r2 = step(r1.grid, r1.ages);
  assert.equal(r2.ages[2 * 10 + 2], 2); // alive before and after -> +1
  // Blinker: center cell is always alive; ends die and are reborn.
  const b = fromCells(10, 10, [[2, 5], [3, 5], [4, 5]]);
  const b1 = step(b, createAges(10, 10));
  // center (3,5) alive in both gens -> age 1
  assert.equal(b1.ages[5 * 10 + 3], 1);
  assert.equal(b1.ages[5 * 10 + 2], 0); // (2,5) dies
  assert.equal(b1.ages[5 * 10 + 4], 0); // (4,5) dies
  const b2 = step(b1.grid, b1.ages);
  assert.equal(b2.ages[5 * 10 + 3], 2); // center keeps aging
  // newborn (2,5) gets age 1
  assert.equal(b2.ages[5 * 10 + 2], 1);
});

test("ages saturate at 255", () => {
  const g = fromCells(10, 10, [[2, 2], [3, 2], [2, 3], [3, 3]]);
  const ages = new Uint8Array(100).fill(255);
  const r = step(g, ages);
  assert.equal(r.ages[2 * 10 + 2], 255);
});