// Cell index <-> row/column, and side-adjacent neighbours. Cell index = row * size + col.

export function rowOf(i: number, size: number): number {
  return Math.floor(i / size);
}

export function colOf(i: number, size: number): number {
  return i % size;
}

/** The (up to 4) cells that share a side with cell i. */
export function neighbours4(i: number, size: number): number[] {
  const r = rowOf(i, size), c = colOf(i, size);
  const out: number[] = [];
  if (r > 0) out.push(i - size);
  if (r < size - 1) out.push(i + size);
  if (c > 0) out.push(i - 1);
  if (c < size - 1) out.push(i + 1);
  return out;
}
