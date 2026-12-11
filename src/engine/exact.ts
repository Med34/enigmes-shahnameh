// Exact solution counting by backtracking. Used to prove a puzzle has exactly one solution.
import { isDir, holds } from './clues';
import { colOf, rowOf } from './grid';
import { WALKABLE, type Clue, type Layout, type PuzzleCore } from './types';

/** Constraint between two people: ok(cell of a, cell of b). */
interface Pair {
  a: number;
  b: number;
  ok: (ca: number, cb: number) => boolean;
}

export interface Compiled {
  n: number;
  people: number;
  /** allowed[p][cell]: the cell is walkable and satisfies every single-person part of p's clue. */
  allowed: Uint8Array[];
  /** pairsOf[p]: every two-person constraint that involves p. */
  pairsOf: Pair[][];
  alone: boolean[];
}

/** Splits 'and' clues into their parts. */
export function conjuncts(c: Clue): Exclude<Clue, { kind: 'and' }>[] {
  return c.kind === 'and' ? [...conjuncts(c.parts[0]), ...conjuncts(c.parts[1])] : [c];
}

export function isRelation(c: Clue): c is Extract<Clue, { other: number }> {
  return c.kind === 'sameRoomAs' || c.kind === 'notSameRoomAs' || c.kind === 'direction';
}

function pairCheck(c: Extract<Clue, { other: number }>, layout: Layout): (ca: number, cb: number) => boolean {
  const { roomOf, size } = layout;
  switch (c.kind) {
    case 'sameRoomAs':
      return (ca, cb) => roomOf[ca] === roomOf[cb];
    case 'notSameRoomAs':
      return (ca, cb) => roomOf[ca] !== roomOf[cb];
    case 'direction':
      return (ca, cb) => isDir(ca, cb, c.dir, size);
  }
}

export function compile(p: PuzzleCore): Compiled {
  const { layout, clues } = p;
  const n = layout.size;
  const people = clues.length;
  const cells = n * n;
  const allowed: Uint8Array[] = [];
  const pairsOf: Pair[][] = Array.from({ length: people }, () => []);
  const alone = new Array<boolean>(people).fill(false);
  // Single-person parts only look at pos[person]; a scratch position vector is enough to evaluate them.
  const scratch = new Array<number>(people).fill(0);
  for (let person = 0; person < people; person++) {
    const unary: Clue[] = [];
    for (const c of conjuncts(clues[person])) {
      if (isRelation(c)) {
        const pair = { a: person, b: c.other, ok: pairCheck(c, layout) };
        pairsOf[person].push(pair);
        if (c.other !== person) pairsOf[c.other].push(pair);
      } else if (c.kind === 'alone') {
        alone[person] = true;
      } else {
        unary.push(c);
      }
    }
    const mask = new Uint8Array(cells);
    for (let cell = 0; cell < cells; cell++) {
      const o = layout.objects[cell];
      if (o !== null && !WALKABLE[o]) continue;
      scratch[person] = cell;
      if (unary.every((c) => holds(c, person, scratch, layout))) mask[cell] = 1;
    }
    allowed.push(mask);
  }
  return { n, people, allowed, pairsOf, alone };
}

/** Number of solutions, stopping as soon as `limit` is reached. */
export function countSolutions(p: PuzzleCore, limit = 2): number {
  let count = 0;
  search(p, () => ++count < limit);
  return count;
}

export function firstSolution(p: PuzzleCore): number[] | null {
  let found: number[] | null = null;
  search(p, (pos) => {
    found = [...pos];
    return false;
  });
  return found;
}

/** Up to `limit` solutions (each: cell of every person). */
export function findSolutions(p: PuzzleCore, limit = 2): number[][] {
  const out: number[][] = [];
  search(p, (pos) => {
    out.push([...pos]);
    return out.length < limit;
  });
  return out;
}

/** Calls onSolution(pos) for each solution while it returns true. */
function search(p: PuzzleCore, onSolution: (pos: Int32Array) => boolean): void {
  const { layout, victim } = p;
  const { n, people, allowed, pairsOf, alone } = compile(p);
  const cells = n * n;
  const roomOf = layout.roomOf;
  const pos = new Int32Array(people).fill(-1);
  const rowUsed = new Uint8Array(n);
  const colUsed = new Uint8Array(n);
  const inRoom = new Int32Array(layout.rooms.length);
  const aloneIn = new Int32Array(layout.rooms.length);
  const buf: Int32Array[] = Array.from({ length: people + 1 }, () => new Int32Array(cells));

  const feasible = (person: number, cell: number): boolean => {
    if (!allowed[person][cell] || rowUsed[rowOf(cell, n)] || colUsed[colOf(cell, n)]) return false;
    const room = roomOf[cell];
    if (aloneIn[room] > 0 || (alone[person] && inRoom[room] > 0)) return false;
    // Murderer rule: the victim's room holds the victim and exactly one suspect, so never a third person.
    if (inRoom[room] >= 2 && (person === victim || (pos[victim] >= 0 && roomOf[pos[victim]] === room))) return false;
    for (const pr of pairsOf[person]) {
      const other = pr.a === person ? pr.b : pr.a;
      const oc = pos[other];
      if (oc < 0) continue;
      if (pr.a === person ? !pr.ok(cell, oc) : !pr.ok(oc, cell)) return false;
    }
    return true;
  };

  let stop = false;
  const place = (person: number, cell: number, d: 1 | -1) => {
    pos[person] = d === 1 ? cell : -1;
    rowUsed[rowOf(cell, n)] = d === 1 ? 1 : 0;
    colUsed[colOf(cell, n)] = d === 1 ? 1 : 0;
    inRoom[roomOf[cell]] += d;
    if (alone[person]) aloneIn[roomOf[cell]] += d;
  };

  const step = (depth: number): void => {
    if (depth === people) {
      if (inRoom[roomOf[pos[victim]]] === 2 && !onSolution(pos)) stop = true;
      return;
    }
    // Most constrained person first.
    let best = -1;
    let bestCount = Infinity;
    for (let person = 0; person < people; person++) {
      if (pos[person] >= 0) continue;
      let k = 0;
      for (let cell = 0; cell < cells && k < bestCount; cell++) if (feasible(person, cell)) k++;
      if (k < bestCount) {
        best = person;
        bestCount = k;
        if (k === 0) return;
      }
    }
    const list = buf[depth];
    let len = 0;
    for (let cell = 0; cell < cells; cell++) if (feasible(best, cell)) list[len++] = cell;
    for (let i = 0; i < len && !stop; i++) {
      place(best, list[i], 1);
      step(depth + 1);
      place(best, list[i], -1);
    }
  };

  step(0);
}
