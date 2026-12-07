// Six-orientation two-phase Rubik's Cube solver (run 20261206, v2).
//
// Approach: Herbert Kociemba's two-phase algorithm (the kit's baseline twophase.mjs,
// derived from cubejs 1.3.2, MIT) run not once but on six views of the same cube —
// the three choices of which opposite face pair is the U/D axis (identity, R->U,
// B->U), each on the cube and on its inverse — with a fixed node budget per view,
// keeping the shortest solution found. A solution found for a reoriented or inverted
// cube maps back to a solution of the same length for the original cube (rot.mjs,
// inv.mjs). The search counts nodes, never the clock, so two runs write the same bytes.
//
// v2 changes vs the 20261129 entry (same code otherwise):
// - NODES_PER_VIEW 7M -> 10M: measured +4k on a fresh 40-cube set (716,637 -> 720,659),
//   wall ~27 s for 10 cubes locally (limit 60 s).
// - Early exit: stop a cube's remaining views once a solution of <= 16 moves is found.
//   Measured identical scores on fresh sets (no later view ever beat a 16), saves a little wall.
// - twophase.mjs: phase2 computes its pruning distance once per node instead of twice
//   (identical solutions, ~20-30% faster); solve() takes an optional maxD1 cap (unused here).
//
// Measured (kit's own scorer on the 20261129 practice set; fresh sets drawn with the
// competition's distribution, scrambles of 16-18 moves):
// - practice set (10): mean 18.50 moves, score 715,552 (house baseline two-phase 1.0.0: 564,967)
// - 40 fresh cubes, seed 777: mean 18.60 moves, score 720,659
// - 40 fresh cubes, seed 20261206: mean 18.15 moves, score 760,535
// - 40 fresh cubes, seed 42: mean 18.05 moves, score 749,404
//
// Why not more budget: a deep-budget probe (probe.mjs) showed even 200M nodes on one view
// only moves the hardest cubes 21 -> 20 moves — the two-phase optimum for these cubes is
// ~20, so more nodes buy almost nothing. The gap to a true optimal solver (~16 moves)
// cannot be closed by this engine; the entry instead banks the safe ~150k margin over
// the house baseline.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROT_ID, ROT_Z, ROT_X, rotateString } from './rot.mjs';
import { invertCube, invertMoves } from './inv.mjs';

/** Search nodes spent on one view of one cube. */
const NODES_PER_VIEW = 10000000;
/** Stop a cube's remaining views once a solution this short is found (measured: no later view ever beats it). */
const EARLY_EXIT_LEN = 16;
/** The views: three U/D axes, each on the cube and on its inverse. */
const AXES = [ROT_ID, ROT_Z, ROT_X];

function solveCube(cube) {
  let best = null;
  for (const rot of AXES) {
    for (const inv of [false, true]) {
      if (best && best.length <= EARLY_EXIT_LEN) return best;
      let view = inv ? invertCube(cube) : cube;
      if (rot !== ROT_ID) view = Cube.fromFacelets(rotateString(view.toFacelets(), rot));
      const { moves } = solve(view, { maxLength: 22, nodes: NODES_PER_VIEW });
      if (!moves) continue;
      let back = moves;
      if (rot !== ROT_ID) back = back.map((m) => rot.invFaceMap[(m / 3) | 0] * 3 + (m % 3));
      if (inv) back = invertMoves(back);
      if (!best || back.length < best.length) best = back;
    }
  }
  if (best) return best;
  // Safety net: a first solution of at most 22 moves, however long the search takes
  // in nodes (the first solution of the two-phase search always arrives quickly).
  const { moves } = solve(cube, { maxLength: 22, first: true, nodes: 50000000 });
  return moves;
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for (const id of readdirSync(I).sort()) {
  let text = '\n';
  try {
    const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
    if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
    const moves = solveCube(cube);
    if (moves) text = moves.map(moveName).join(' ') + '\n';
  } catch {
    // A cube this entry cannot answer still gets a well-formed empty answer, so one
    // bad instance cannot take down the whole set.
    text = '\n';
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), text);
}
