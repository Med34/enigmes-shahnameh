// Human-style solver. It only rates puzzles (the hardest technique tier they need); it never explains anything
// to the player. Every technique is sound: it only removes candidates that belong to no solution.
//   tier 0  initialState  single-person clues + walkability
//   tier 1  singles       a placed person clears its row and column; a line only one person can fill
//   tier 2  relations     two-person clues, 'alone', the murderer rule
//   tier 3  subsets       k people (k = 2, 3) sharing exactly k rows (or columns), and the reverse
//   tier 4  lookahead     suppose a placement, propagate tiers 1-3, remove it on contradiction
import { holds } from './clues';
import { compile, type Compiled } from './exact';
import { colOf, rowOf } from './grid';
import type { PuzzleCore, Rating } from './types';

export interface CandState {
  core: PuzzleCore;
  /** cand[p][cell] = 1 while person p may still stand on cell. */
  cand: Uint8Array[];
}

const compiledCache = new WeakMap<PuzzleCore, Compiled>();
function compiled(core: PuzzleCore): Compiled {
  let c = compiledCache.get(core);
  if (!c) {
    c = compile(core);
    compiledCache.set(core, c);
  }
  return c;
}

export function initialState(core: PuzzleCore): CandState {
  return { core, cand: compiled(core).allowed.map((m) => m.slice()) };
}

function clone(st: CandState): CandState {
  return { core: st.core, cand: st.cand.map((m) => m.slice()) };
}

/** Cells still open to person p. */
function cellsOf(m: Uint8Array): number[] {
  const out: number[] = [];
  for (let i = 0; i < m.length; i++) if (m[i]) out.push(i);
  return out;
}

/** Bitmask of the rows (by = rowOf) or columns (by = colOf) where m has a candidate. */
function lineMask(m: Uint8Array, n: number, by: typeof rowOf): number {
  let mask = 0;
  for (let i = 0; i < m.length; i++) if (m[i]) mask |= 1 << by(i, n);
  return mask;
}

const popcount = (x: number) => {
  let k = 0;
  for (; x; x &= x - 1) k++;
  return k;
};

/** Removes from person p every cell whose line (row or column) is in `lines`; returns true if anything changed. */
function removeLines(m: Uint8Array, n: number, by: typeof rowOf, lines: number): boolean {
  let changed = false;
  for (let i = 0; i < m.length; i++) {
    if (m[i] && lines & (1 << by(i, n))) {
      m[i] = 0;
      changed = true;
    }
  }
  return changed;
}

/** Keeps only the cells of p whose line is in `lines`. */
function keepLines(m: Uint8Array, n: number, by: typeof rowOf, lines: number): boolean {
  return removeLines(m, n, by, ~lines);
}

// ---------------------------------------------------------------------------------------------
// Tier 1

export function singles(st: CandState): boolean {
  const n = st.core.layout.size;
  const people = st.cand.length;
  let changed = false;
  for (const by of [rowOf, colOf]) {
    const masks = st.cand.map((m) => lineMask(m, n, by));
    // A person confined to one line (in particular a placed person) takes it from everybody else.
    for (let p = 0; p < people; p++) {
      if (popcount(masks[p]) !== 1) continue;
      for (let q = 0; q < people; q++) {
        if (q !== p && masks[q] & masks[p] && removeLines(st.cand[q], n, by, masks[p])) {
          changed = true;
          masks[q] = lineMask(st.cand[q], n, by);
        }
      }
    }
    // A line that only one person can fill confines that person to it.
    for (let line = 0; line < n; line++) {
      const bit = 1 << line;
      let who = -1;
      let count = 0;
      for (let p = 0; p < people && count < 2; p++) {
        if (masks[p] & bit) {
          who = p;
          count++;
        }
      }
      if (count === 1 && masks[who] !== bit && keepLines(st.cand[who], n, by, bit)) {
        changed = true;
        masks[who] = bit;
      }
    }
  }
  return changed;
}

// ---------------------------------------------------------------------------------------------
// Tier 2

export function relations(st: CandState): boolean {
  const { layout, victim } = st.core;
  const n = layout.size;
  const { pairsOf, alone } = compiled(st.core);
  const people = st.cand.length;
  const cand = st.cand;
  const roomOf = layout.roomOf;
  let changed = false;

  // Two-person clues: keep a cell only if the other person still has a compatible cell (other row, other column).
  const seen = new Set<object>();
  for (const list of pairsOf) {
    for (const pr of list) {
      if (seen.has(pr) || pr.a === pr.b) continue;
      seen.add(pr);
      const revise = (self: number, other: number, ok: (mine: number, theirs: number) => boolean) => {
        const theirs = cellsOf(cand[other]);
        for (const c of cellsOf(cand[self])) {
          const r = rowOf(c, n), k = colOf(c, n);
          if (!theirs.some((d) => rowOf(d, n) !== r && colOf(d, n) !== k && ok(c, d))) {
            cand[self][c] = 0;
            changed = true;
          }
        }
      };
      revise(pr.a, pr.b, (ca, cb) => pr.ok(ca, cb));
      revise(pr.b, pr.a, (cb, ca) => pr.ok(ca, cb));
    }
  }

  // From here on, `lists` may be a superset of the live candidates: every deduction below stays sound.
  const lists = cand.map(cellsOf);
  const roomsOf = lists.map((l) => new Set(l.map((c) => roomOf[c])));
  const forcedRoom = roomsOf.map((s) => (s.size === 1 ? [...s][0] : -1));
  const clearRoom = (p: number, room: number) => {
    for (let c = 0; c < cand[p].length; c++) {
      if (cand[p][c] && roomOf[c] === room) {
        cand[p][c] = 0;
        changed = true;
      }
    }
  };

  // 'alone': nobody else in that person's room.
  for (let p = 0; p < people; p++) {
    if (!alone[p]) continue;
    for (let q = 0; q < people; q++) {
      if (q === p) continue;
      if (forcedRoom[q] >= 0) clearRoom(p, forcedRoom[q]);
      if (forcedRoom[p] >= 0) clearRoom(q, forcedRoom[p]);
    }
  }

  // Murderer rule: the victim's room holds exactly one other person.
  const canJoin = (q: number, room: number, notRow: number, notCol: number) =>
    !alone[q] && lists[q].some((d) => roomOf[d] === room && rowOf(d, n) !== notRow && colOf(d, n) !== notCol);
  const others = [...Array(people).keys()].filter((q) => q !== victim);
  for (const c of lists[victim]) {
    const room = roomOf[c];
    const forced = others.filter((q) => forcedRoom[q] === room).length;
    const possible = others.filter((q) => canJoin(q, room, rowOf(c, n), colOf(c, n))).length;
    if (forced >= 2 || possible === 0) {
      cand[victim][c] = 0;
      changed = true;
    }
  }
  const vRooms = new Set(cellsOf(cand[victim]).map((c) => roomOf[c]));
  if (vRooms.size === 1) {
    const room = [...vRooms][0];
    const forced = others.filter((q) => forcedRoom[q] === room);
    if (forced.length === 1) for (const q of others) if (q !== forced[0]) clearRoom(q, room);
    const possible = others.filter((q) => !alone[q] && lists[q].some((d) => roomOf[d] === room));
    if (possible.length === 1) {
      const q = possible[0];
      for (let d = 0; d < cand[q].length; d++) {
        if (cand[q][d] && roomOf[d] !== room) {
          cand[q][d] = 0;
          changed = true;
        }
      }
    }
  }
  return changed;
}

// ---------------------------------------------------------------------------------------------
// Tier 3

export function subsets(st: CandState): boolean {
  const n = st.core.layout.size;
  const people = st.cand.length;
  let changed = false;
  for (const by of [rowOf, colOf]) {
    const masks = st.cand.map((m) => lineMask(m, n, by));
    for (const k of [2, 3]) {
      // k people whose lines total k: those lines are theirs.
      for (const group of combinations(people, k)) {
        let union = 0;
        for (const p of group) union |= masks[p];
        if (popcount(union) !== k) continue;
        for (let q = 0; q < people; q++) {
          if (!group.includes(q) && masks[q] & union && removeLines(st.cand[q], n, by, union)) {
            changed = true;
            masks[q] = lineMask(st.cand[q], n, by);
          }
        }
      }
      // k lines that only k people can fill: those people stay in them.
      for (const lines of combinations(n, k)) {
        let set = 0;
        for (const l of lines) set |= 1 << l;
        const who: number[] = [];
        for (let p = 0; p < people; p++) if (masks[p] & set) who.push(p);
        if (who.length !== k) continue;
        for (const p of who) {
          if (masks[p] & ~set && keepLines(st.cand[p], n, by, set)) {
            changed = true;
            masks[p] = lineMask(st.cand[p], n, by);
          }
        }
      }
    }
  }
  return changed;
}

const combinationCache = new Map<string, number[][]>();
function combinations(n: number, k: number): number[][] {
  const key = `${n}/${k}`;
  let out = combinationCache.get(key);
  if (out) return out;
  const acc: number[][] = [];
  const pick = (start: number, chosen: number[]) => {
    if (chosen.length === k) {
      acc.push(chosen);
      return;
    }
    for (let i = start; i < n; i++) pick(i + 1, [...chosen, i]);
  };
  pick(0, []);
  combinationCache.set(key, (out = acc));
  return out;
}

// ---------------------------------------------------------------------------------------------
// Tier 4

const TIERS_1_TO_3 = [singles, relations, subsets];

/** Applies tiers 1-3 until nothing changes; false on contradiction. */
function propagate(st: CandState): boolean {
  for (;;) {
    if (contradiction(st)) return false;
    if (!TIERS_1_TO_3.some((t) => t(st))) return !contradiction(st);
  }
}

export function lookahead(st: CandState): boolean {
  const order = st.cand
    .map((m, p) => ({ p, cells: cellsOf(m) }))
    .filter((x) => x.cells.length > 1)
    .sort((a, b) => a.cells.length - b.cells.length);
  // One sweep removes every supposition that leads to a contradiction.
  let changed = false;
  for (const { p, cells } of order) {
    for (const c of cells) {
      if (!st.cand[p][c] || cellsOf(st.cand[p]).length < 2) continue;
      const trial = clone(st);
      trial.cand[p].fill(0);
      trial.cand[p][c] = 1;
      if (!propagate(trial)) {
        st.cand[p][c] = 0;
        changed = true;
      }
    }
  }
  return changed;
}

// ---------------------------------------------------------------------------------------------
// Rating

function contradiction(st: CandState): boolean {
  const n = st.core.layout.size;
  if (st.cand.some((m) => !m.includes(1))) return true;
  const full = (1 << n) - 1;
  for (const by of [rowOf, colOf]) {
    if (st.cand.reduce((u, m) => u | lineMask(m, n, by), 0) !== full) return true;
  }
  return false;
}

function placementOf(st: CandState): number[] | null {
  const cells = st.cand.map(cellsOf);
  return cells.every((c) => c.length === 1) ? cells.map((c) => c[0]) : null;
}

function isSolution(core: PuzzleCore, pos: number[]): boolean {
  const { layout, victim, clues } = core;
  const n = layout.size;
  if (new Set(pos.map((c) => rowOf(c, n))).size !== pos.length) return false;
  if (new Set(pos.map((c) => colOf(c, n))).size !== pos.length) return false;
  if (!clues.every((c, p) => holds(c, p, pos, layout))) return false;
  const vr = layout.roomOf[pos[victim]];
  return pos.filter((c, p) => p !== victim && layout.roomOf[c] === vr).length === 1;
}

const TIERS: [Rating['maxTier'], (st: CandState) => boolean][] = [
  [1, singles],
  [2, relations],
  [3, subsets],
  [4, lookahead],
];

/** Always applies the lowest tier that makes progress, then starts again from tier 1. */
export function rate(core: PuzzleCore): Rating & { placement: number[] | null } {
  const st = initialState(core);
  let maxTier: Rating['maxTier'] = 0;
  let steps = 0;
  for (;;) {
    if (contradiction(st) || placementOf(st)) break;
    const hit = TIERS.find(([, technique]) => technique(st));
    if (!hit) break;
    if (hit[0] > maxTier) maxTier = hit[0];
    steps++;
  }
  const placement = contradiction(st) ? null : placementOf(st);
  const solved = placement !== null && isSolution(core, placement);
  return { solved, maxTier, steps, placement: solved ? placement : null };
}
