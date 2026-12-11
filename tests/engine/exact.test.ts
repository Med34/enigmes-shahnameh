import { describe, expect, it } from 'vitest';
import { holds, trueClues } from '../../src/engine/clues';
import { countSolutions, findSolutions, firstSolution } from '../../src/engine/exact';
import { generateLayout } from '../../src/engine/layout';
import { PLACES } from '../../src/engine/places';
import { createRng } from '../../src/engine/rng';
import type { PuzzleCore } from '../../src/engine/types';
import type { Layout } from '../../src/engine/types';
import { isWalkable } from '../helpers';
import { CLUES4, L4, PUZ4, SOL4 } from '../fixtures';

describe('countSolutions / firstSolution', () => {
  it('PUZ4 has a unique solution', () => {
    expect(countSolutions(PUZ4)).toBe(1);
    expect(firstSolution(PUZ4)).toEqual(SOL4);
  });

  it('without the "south" relation there are two solutions', () =>
    expect(countSolutions({ ...PUZ4, clues: [...CLUES4.slice(0, 3), { kind: 'inRoom', room: 3 }] })).toBe(2));

  it('the murderer rule rules out a victim alone in its room', () =>
    expect(countSolutions({ layout: L4, victim: 0, clues: [{ kind: 'onObject', object: 'rug' }, { kind: 'inRoom', room: 1 },
      { kind: 'inRoom', room: 3 }, { kind: 'inRoom', room: 3 }] })).toBe(0));

  it('the murderer rule rules out a third person in the victim room', () => {
    // 3×3, room 0 = the diagonal (0, 4, 8). Without the rule, the 3 people could take the diagonal in 3! = 6 ways.
    const D3: Layout = { size: 3, placeId: 'test', roomOf: [0, 1, 1, 1, 0, 1, 1, 1, 0],
      rooms: [{ name: 'A', inPhrase: 'dans A' }, { name: 'B', inPhrase: 'dans B' }], objects: Array(9).fill(null) };
    const inA = { kind: 'inRoom' as const, room: 0 };
    expect(countSolutions({ layout: D3, victim: 0, clues: [inA, inA, inA] }, 10)).toBe(0);
  });

  it('counts every completion (two people free on the edge)', () => {
    // p0 on the rug, victim p1 on the cushion; p2 and p3 must take cells 11 and 14 (10 is a column), in either order
    const clues = [CLUES4[0], CLUES4[1], { kind: 'edge' as const }, { kind: 'edge' as const }];
    expect(countSolutions({ layout: L4, victim: 1, clues }, 10)).toBe(2);
  });

  it('an "alone" clue rules out company in the room', () => {
    // same as above, but p2 must be alone: p2 and p3 both sit in room 3 in both solutions → none left
    const clues = [CLUES4[0], CLUES4[1], { kind: 'alone' as const }, { kind: 'edge' as const }];
    expect(countSolutions({ layout: L4, victim: 1, clues }, 10)).toBe(0);
  });

  it('findSolutions returns the distinct placements themselves, up to the limit', () => {
    const two = { ...PUZ4, clues: [...CLUES4.slice(0, 3), { kind: 'inRoom', room: 3 } as const] };
    const found = findSolutions(two);
    expect(found).toHaveLength(2);
    expect(found).toContainEqual(SOL4);
    expect(found[0]).not.toEqual(found[1]);
    for (const pos of found) two.clues.forEach((c, i) => expect(holds(c, i, pos, L4)).toBe(true));
    const edges = { layout: L4, victim: 1, clues: [{ kind: 'edge' }, { kind: 'edge' }, { kind: 'edge' }, { kind: 'edge' }] as const };
    expect(findSolutions({ ...edges, clues: [...edges.clues] }, 3)).toHaveLength(3);
  });

  it('respects limit', () =>
    expect(countSolutions({ layout: L4, victim: 1, clues: [{ kind: 'edge' }, { kind: 'edge' }, { kind: 'edge' }, { kind: 'edge' }] }, 3)).toBe(3));

  it('returns null when there is no solution', () =>
    expect(firstSolution({ layout: L4, victim: 0, clues: [{ kind: 'onObject', object: 'rug' }, { kind: 'onObject', object: 'rug' },
      { kind: 'edge' }, { kind: 'edge' }] })).toBeNull());

  it('agrees with brute force on random 5×5 puzzles', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const core = random5(seed);
      expect(countSolutions(core, 10_000), `seed ${seed}`).toBe(bruteCount(core));
    }
  });
});

/** Random layout, random row/column permutation (walkable cells allowed or not), one random true clue each. */
function random5(seed: number): PuzzleCore {
  const rng = createRng(seed);
  const layout = generateLayout(rng, 5, PLACES[seed % PLACES.length]);
  const cols = rng.shuffle([0, 1, 2, 3, 4]);
  const solution = cols.map((c, r) => r * 5 + c);
  const victim = rng.int(5);
  const clues = solution.map((_, p) => rng.pick(trueClues(p, solution, layout)));
  return { layout, victim, clues };
}

/** Tries every assignment of people to rows and columns. */
function bruteCount(core: PuzzleCore): number {
  const { layout, victim, clues } = core;
  const n = layout.size;
  const perms = (xs: number[]): number[][] =>
    xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));
  const all = perms([...Array(n).keys()]);
  let count = 0;
  for (const rows of all) for (const cols of all) {
    const pos = rows.map((r, p) => r * n + cols[p]);
    if (!pos.every((c) => isWalkable(layout, c))) continue;
    if (!clues.every((c, p) => holds(c, p, pos, layout))) continue;
    const vr = layout.roomOf[pos[victim]];
    if (pos.filter((c, p) => p !== victim && layout.roomOf[c] === vr).length !== 1) continue;
    count++;
  }
  return count;
}
