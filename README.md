# Six-orientation two-phase Rubik's Cube solver (v2)

Entry for make.fun `rubiks-cube-solver-01-run-20261206`: one program (`main.ts`,
Node 22, no install step) answers all 10 cubes of a set in one run, well inside
the 60-second wall.

## Method

Herbert Kociemba's two-phase algorithm as the kit's baseline implements it
(`twophase.mjs`, derived from cubejs 1.3.2, MIT — see NOTICE), run on **six views**
of each cube instead of one: the three choices of which opposite face pair is the
U/D axis (identity, R→U, B→U), each on the cube and on its inverse, with a fixed
node budget of 10,000,000 search nodes per view. The shortest solution found wins.

- `rot.mjs` — whole-cube reorientations on the Kociemba facelet string (rotate the
  cube, relabel colours so centres land back on their own faces). A solution of
  the reoriented cube maps back to a solution of the same length for the original.
- `inv.mjs` — the inverse cube (cubie level) and inverse move list. Solving the
  inverse and inverting the moves solves the original in the same number of moves.
- `twophase.mjs` — the kit baseline's solver, with one safe change: phase 2
  computes its pruning distance once per search node instead of twice (identical
  solutions, ~20–30% faster), plus an optional `maxD1` cap (unused by this entry).
- Early exit: a cube's remaining views are skipped once a solution of 16 moves or
  fewer is found — measured to never cost a point (no later view ever beat a 16).
- The search counts nodes, never the clock, so two executions write the same bytes.
  If no view finds a solution within budget (never observed), a first-solution
  search is the safety net; if a cube file is unreadable, it still gets a
  well-formed empty answer so one bad instance cannot take down the set.

## Measured results (honest, kit's own scorer / same scoring rule)

| set | mean moves | score |
| --- | --- | --- |
| kit practice set, run 20261129 (10 cubes) | 18.50 | **715,552** |
| 40 freshly drawn cubes, seed 777 | 18.60 | **720,659** |
| 40 freshly drawn cubes, seed 20261206 | 18.15 | **760,535** |
| 40 freshly drawn cubes, seed 42 | 18.05 | **749,404** |

House baseline (two-phase 1.0.0) scores 564,967 on the practice set. All solutions
verified to actually solve their cubes. Wall time for 10 cubes: ~26 s locally
(limit 60 s). The practice set is saturated — the 7,000,000-node version scored
exactly the same 715,552 there; the 10,000,000 budget buys its gain on fresh sets
(seed 777: 716,637 → 720,659).

A deep-budget probe (200M nodes on one view) moved the hardest cubes only 21 → 20
moves, so the two-phase optimum for these cubes is ~20 and more budget buys almost
nothing; the gap to a true optimal solver (~16 moves) cannot be closed by this
engine. This entry banks the safe ~150k margin over the house baseline instead.
