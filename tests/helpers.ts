// Test-only helpers shared by the engine, game and UI tests.
import { WALKABLE, type Layout } from '../src/engine/types';

/** Cells (indices) that belong to `room`. */
export function cellsOf(layout: Layout, room: number): number[] {
  return layout.roomOf.flatMap((r, i) => (r === room ? [i] : []));
}

/** True when every cell of `room` can be reached from any other through side-adjacent cells of the same room. */
export function isConnected(layout: Layout, room: number): boolean {
  const cells = cellsOf(layout, room);
  if (cells.length === 0) return false;
  const n = layout.size;
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const i = stack.pop()!;
    const r = Math.floor(i / n), c = i % n;
    for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
      const j = rr * n + cc;
      if (layout.roomOf[j] === room && !seen.has(j)) { seen.add(j); stack.push(j); }
    }
  }
  return seen.size === cells.length;
}

export function rowCells(layout: Layout, row: number): number[] {
  return Array.from({ length: layout.size }, (_, c) => row * layout.size + c);
}

export function colCells(layout: Layout, col: number): number[] {
  return Array.from({ length: layout.size }, (_, r) => r * layout.size + col);
}

export function isWalkable(layout: Layout, cell: number): boolean {
  const o = layout.objects[cell];
  return o === null || WALKABLE[o];
}

// ---------------------------------------------------------------------------------------------
// Task 5: random puzzles and hand-made candidate states

import { trueClues } from '../src/engine/clues';
import { generateLayout } from '../src/engine/layout';
import type { CandState } from '../src/engine/logic';
import { PLACES } from '../src/engine/places';
import { createRng } from '../src/engine/rng';
import type { PuzzleCore } from '../src/engine/types';

/** Random layout, random valid solution (murderer rule included), one random true clue per person. */
export function randomPuzzle(seed: number, size: number): { core: PuzzleCore; solution: number[] } {
  const rng = createRng(seed);
  for (;;) {
    const layout = generateLayout(rng, size, PLACES[rng.int(PLACES.length)]);
    for (let attempt = 0; attempt < 50; attempt++) {
      const cols = rng.shuffle(Array.from({ length: size }, (_, i) => i));
      const solution = cols.map((c, r) => r * size + c);
      if (!solution.every((c) => isWalkable(layout, c))) continue;
      const victims = solution
        .map((_, p) => p)
        .filter((p) => solution.filter((c, q) => q !== p && layout.roomOf[c] === layout.roomOf[solution[p]]).length === 1);
      if (victims.length === 0) continue;
      const victim = rng.pick(victims);
      const clues = solution.map((_, p) => rng.pick(trueClues(p, solution, layout)));
      return { core: { layout, victim, clues }, solution };
    }
  }
}

/** Candidates = every walkable cell of the given rows, for each person. */
export function stateWithRows(layout: Layout, rowsPerPerson: number[][]): CandState {
  const n = layout.size;
  const core: PuzzleCore = { layout, victim: 0, clues: rowsPerPerson.map(() => ({ kind: 'notInRoom', room: -1 })) };
  const cand = rowsPerPerson.map((rows) => {
    const m = new Uint8Array(n * n);
    for (const r of rows) for (const c of rowCells(layout, r)) if (isWalkable(layout, c)) m[c] = 1;
    return m;
  });
  return { core, cand };
}

/** Sorted rows where `person` still has a candidate. */
export function rowsOf(st: CandState, person: number): number[] {
  const n = st.core.layout.size;
  return [...new Set([...st.cand[person].keys()].filter((c) => st.cand[person][c]).map((c) => Math.floor(c / n)))].sort((a, b) => a - b);
}

// ---------------------------------------------------------------------------------------------
// Task 8: in-memory Web Storage

/** A Storage backed by a Map, standing in for localStorage. */
export function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}
