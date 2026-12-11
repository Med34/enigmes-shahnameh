import { describe, expect, it } from 'vitest';
import { holds } from '../../src/engine/clues';
import { countSolutions } from '../../src/engine/exact';
import { generatePuzzle } from '../../src/engine/generator';
import { neighbours4 } from '../../src/engine/grid';
import { LEVELS } from '../../src/engine/levels';
import { rate } from '../../src/engine/logic';
import type { Clue, Level, Puzzle } from '../../src/engine/types';
import { isWalkable } from '../helpers';

const IDS = Array.from({ length: 30 }, (_, i) => `c${i}`);

describe.each(['medium', 'hard', 'expert'] as const)('%s', (level) => {
  const seeds = level === 'expert' ? [1, 2, 3, 4, 5, 6] : Array.from({ length: 20 }, (_, i) => i + 1);

  it('makes valid puzzles with a unique solution, within their tier band', () => {
    for (const seed of seeds) {
      const p = generatePuzzle(level, seed, IDS), n = LEVELS[level].size;
      expect(p.id).toBe(`${level}-${seed}`);
      expect(p.level).toBe(level);
      expect(p.layout.size).toBe(n);
      expect(new Set(p.people).size).toBe(n);
      expect(p.people.every((id) => IDS.includes(id))).toBe(true);
      expect(p.clues).toHaveLength(n);
      expect(countSolutions(p)).toBe(1);
      const r = rate(p);
      expect(r.solved).toBe(true);
      expect(r.placement).toEqual(p.solution);
      expect(p.rating).toEqual({ solved: r.solved, maxTier: r.maxTier, steps: r.steps });
      expect(r.maxTier).toBeGreaterThanOrEqual(LEVELS[level].minTier);
      expect(r.maxTier).toBeLessThanOrEqual(LEVELS[level].maxTier);
      const vr = p.layout.roomOf[p.solution[p.victim]];
      expect(p.solution.map((_, i) => i).filter((i) => i !== p.victim && p.layout.roomOf[p.solution[i]] === vr)).toEqual([p.murderer]);
    }
  }, 120_000);

  it('is deterministic', () => expect(generatePuzzle(level, 7, IDS)).toEqual(generatePuzzle(level, 7, IDS)));
});

/** Seeds whose puzzles gave the murderer away before the fix (found by sampling 40 seeds per level). */
const GIVEAWAY_SEEDS: [Level, number[]][] = [
  ['medium', [1, 11, 21, 27, 28]],
  ['hard', [4, 10, 32]],
  ['expert', [6]],
];

it('no clue puts someone in the same room as the victim: it would name the murderer', () => {
  for (const [level, seeds] of GIVEAWAY_SEEDS) {
    for (const seed of seeds) {
      const p = generatePuzzle(level, seed, IDS);
      p.clues.forEach((c, person) => {
        const named = c.kind === 'sameRoomAs' && (person === p.victim || c.other === p.victim);
        expect(named, `${level}-${seed} person ${person}`).toBe(false);
      });
    }
  }
}, 120_000);

it('no suspect names the room the victim names: the two testimonies would give the murderer away', () => {
  const roomOf = (c: Clue): number | null => (c.kind === 'inRoom' ? c.room : c.kind === 'and' ? roomOf(c.parts[0]) : null);
  for (const [level, seeds] of GIVEAWAY_SEEDS) {
    for (const seed of seeds) {
      const p = generatePuzzle(level, seed, IDS);
      const room = roomOf(p.clues[p.victim]);
      if (room === null) continue;
      p.clues.forEach((c, person) => {
        if (person !== p.victim) expect(roomOf(c), `${level}-${seed} person ${person}`).not.toBe(room);
      });
    }
  }
}, 120_000);

it('beside clues never reach through a wall', () => {
  // Checked on the layout directly, not through holds(): the object must touch the speaker's cell inside its room.
  const besideIn = (c: Clue): Clue[] => (c.kind === 'besideObject' ? [c] : c.kind === 'and' ? c.parts.flatMap(besideIn) : []);
  let seen = 0;
  for (const level of ['medium', 'hard', 'expert'] as const) {
    for (let seed = 1; seed <= (level === 'expert' ? 4 : 12); seed++) {
      const p = generatePuzzle(level, seed, IDS), { size, roomOf, objects } = p.layout;
      p.clues.forEach((clue, person) => {
        const cell = p.solution[person];
        for (const b of besideIn(clue)) {
          if (b.kind !== 'besideObject') continue;
          seen++;
          const near = neighbours4(cell, size).filter((j) => objects[j] === b.object && roomOf[j] === roomOf[cell]);
          expect(near.length, `${level}-${seed} person ${person}`).toBeGreaterThan(0);
        }
      });
    }
  }
  expect(seen).toBeGreaterThan(0);
}, 120_000);

it('does not give away rows through the order of people', () => {
  // over many puzzles, person 0 must not always sit in row 0
  const rows = Array.from({ length: 20 }, (_, s) => {
    const p = generatePuzzle('medium', 100 + s, IDS);
    return Math.floor(p.solution[0] / p.layout.size);
  });
  expect(new Set(rows).size).toBeGreaterThan(2);
});

it('never gives an "and" clue whose second part adds nothing to the room', () => {
  // e.g. « J'étais au hammam, mais pas sur un tapis. » when the hammam has no rug
  const fits = (p: Puzzle, clue: Clue, person: number) =>
    p.layout.roomOf.filter((_, cell) => {
      const pos = [...p.solution];
      pos[person] = cell;
      return isWalkable(p.layout, cell) && holds(clue, person, pos, p.layout);
    }).length;
  for (const level of ['medium', 'hard', 'expert'] as const) {
    for (let seed = 1; seed <= 10; seed++) {
      const p = generatePuzzle(level, seed, IDS);
      p.clues.forEach((clue, i) => {
        if (clue.kind === 'and') expect(fits(p, clue, i), `${p.id}, person ${i}`).toBeLessThan(fits(p, clue.parts[0], i));
      });
    }
  }
}, 60_000);

it('always terminates (200 seeds, medium)', () => {
  for (let s = 1000; s < 1200; s++) expect(countSolutions(generatePuzzle('medium', s, IDS))).toBe(1);
}, 300_000);

it('makes an expert puzzle in under 3 s on average on the PC', () => {
  const t = performance.now();
  for (let s = 1; s <= 5; s++) generatePuzzle('expert', 500 + s, IDS);
  expect((performance.now() - t) / 5).toBeLessThan(3000);
}, 60_000);
