// Whole-cube reorientations for the Kociemba facelet string (faces U, R, F, D, L, B).
//
// rotateString(s, rot): physically rotate the cube by R (the facelet at position p
// moves to R(p)), then relabel every colour letter by R, so centres land back on
// their own faces and the result is a valid cube state for Cube.fromFacelets.
// Solving the reoriented cube with the two-phase solver (whose subgroup is tied to
// the U/D axis) and mapping the moves back through R^-1 gives a solution of the same
// length for the original cube: a move on face f' of the reoriented cube is a move
// on face invFaceMap[f'] of the original, same power (rotations preserve handedness).
//
// The geometry: each facelet has a 3D position (x, y, z) on the cube surface and an
// outward normal, derived from the net layout in cube.mjs's header (faces read row
// by row as seen from outside, U up for R, F, L and B, F at the bottom of U's
// picture and at the top of D's). A rotation is a signed axis permutation.
const FACES = 'URFDLB';
function faceletGeom(face, r, c) {
  switch (face) {
    case 0: return [c - 1, 1, r - 1, 0, 1, 0]; // U
    case 1: return [1, 1 - r, 1 - c, 1, 0, 0]; // R
    case 2: return [c - 1, 1 - r, 1, 0, 0, 1]; // F
    case 3: return [c - 1, -1, 1 - r, 0, -1, 0]; // D
    case 4: return [-1, 1 - r, c - 1, -1, 0, 0]; // L
    case 5: return [1 - c, 1 - r, -1, 0, 0, -1]; // B
  }
}
const key = (v) => v.join(',');
const geomToIndex = new Map();
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
  geomToIndex.set(key(faceletGeom(f, r, c)), f * 9 + r * 3 + c);
const NORMAL_OF = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

export function makeRotation(R) {
  const perm = new Array(54);
  const faceMap = new Array(6);
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const [x, y, z, nx, ny, nz] = faceletGeom(f, r, c);
    const [x2, y2, z2] = R([x, y, z]);
    const [nx2, ny2, nz2] = R([nx, ny, nz]);
    perm[f * 9 + r * 3 + c] = geomToIndex.get(key([x2, y2, z2, nx2, ny2, nz2]));
  }
  for (let f = 0; f < 6; f++) {
    const [nx2, ny2, nz2] = R(NORMAL_OF[f]);
    faceMap[f] = NORMAL_OF.findIndex((n) => n[0] === nx2 && n[1] === ny2 && n[2] === nz2);
  }
  const invFaceMap = new Array(6);
  for (let f = 0; f < 6; f++) invFaceMap[faceMap[f]] = f;
  return { perm, faceMap, invFaceMap };
}

/** Rotate the cube by R, then relabel colours by R (letter f -> faceMap[f]). */
export function rotateString(s, rot) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[rot.perm[i]] = FACES[rot.faceMap[FACES.indexOf(s[i])]];
  return out.join('');
}

/** Identity: U/D stays the U/D axis. */
export const ROT_ID = makeRotation(([x, y, z]) => [x, y, z]);
/** R becomes the new U: the R/L pair is the U/D axis. */
export const ROT_Z = makeRotation(([x, y, z]) => [-y, x, z]);
/** B becomes the new U: the F/B pair is the U/D axis. */
export const ROT_X = makeRotation(([x, y, z]) => [x, -z, y]);
