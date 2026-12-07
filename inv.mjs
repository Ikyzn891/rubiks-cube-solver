// Inverse of a cube (cubie level) and of a move list.
//
// Solving the inverse cube and inverting the moves (reversed order, each quarter
// turn flipped) solves the original cube in the same number of moves. The two-phase
// search tree of the inverse differs from the original's, so it is another view
// worth searching.
import { Cube } from './cube.mjs';

export function invertCube(c) {
  const out = new Cube();
  for (let i = 0; i < 8; i++) { out.cp[c.cp[i]] = i; out.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { out.ep[c.ep[i]] = i; out.eo[c.ep[i]] = c.eo[i]; }
  return out;
}

export function invertMoves(moves) {
  const out = [];
  for (let j = moves.length - 1; j >= 0; j--) {
    const m = moves[j], face = (m / 3) | 0, pow = m % 3;
    out.push(face * 3 + (pow === 0 ? 2 : pow === 2 ? 0 : 1));
  }
  return out;
}
