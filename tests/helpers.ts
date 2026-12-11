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
