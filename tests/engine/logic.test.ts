import { describe, expect, it } from 'vitest';
import { countSolutions } from '../../src/engine/exact';
import { initialState, lookahead, rate, relations, singles, subsets, type CandState } from '../../src/engine/logic';
import { L4, PUZ4, SOL4 } from '../fixtures';
import { randomPuzzle, rowsOf, stateWithRows } from '../helpers';

const cellsOf = (st: CandState, p: number) => [...st.cand[p].keys()].filter((c) => st.cand[p][c]);

describe('techniques', () => {
  it('initialState applies single-person clues and walkability', () => {
    const st = initialState(PUZ4);
    expect(cellsOf(st, 0)).toEqual([0]); // the only rug
    expect(cellsOf(st, 2)).toEqual([11, 14]); // room 3 next to the column
    expect(cellsOf(st, 3)).toHaveLength(14); // relation only: every walkable cell
  });

  it('singles clears the row and column of a placed person', () => {
    const st = initialState(PUZ4);
    expect(singles(st)).toBe(true);
    expect(cellsOf(st, 3)).toEqual([11, 14, 15]);
  });

  it('singles confines the only person who can fill a row', () => {
    const st = stateWithRows(L4, [[0, 1], [0, 1], [1, 2], [1, 2, 3]]);
    expect(singles(st)).toBe(true);
    expect(rowsOf(st, 3)).toEqual([3]);
  });

  it('relations narrows both sides of a direction clue', () => {
    const st = initialState(PUZ4);
    while (singles(st));
    expect(relations(st)).toBe(true);
    expect(cellsOf(st, 2)).toEqual([11]);
    expect(cellsOf(st, 3)).toEqual([14]); // 15 shares a column with 11 and a row with 14
  });

  it('subsets removes reserved rows', () => {
    const st = stateWithRows(L4, [[0, 1], [0, 1], [0, 1, 2], [2, 3]]);
    expect(subsets(st)).toBe(true);
    expect(rowsOf(st, 2)).toEqual([2]);
  });

  it('no technique ever removes a cell of the true solution', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { core, solution } = randomPuzzle(seed, 6);
      for (const technique of [singles, relations, subsets, lookahead]) {
        const st = initialState(core);
        for (let i = 0; i < 20 && technique(st); i++);
        solution.forEach((cell, p) => expect(st.cand[p][cell], `seed ${seed}, ${technique.name}, person ${p}`).toBe(1));
      }
    }
  });
});

describe('rate', () => {
  it('solves PUZ4 at tier 2', () => {
    const r = rate(PUZ4);
    expect(r.solved).toBe(true);
    expect(r.placement).toEqual(SOL4);
    expect(r.maxTier).toBe(2);
    expect(r.steps).toBeGreaterThan(0);
  });

  it('never claims to solve an ambiguous puzzle, and is right when it solves', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { core, solution } = randomPuzzle(seed, 6);
      const r = rate(core), n = countSolutions(core);
      if (r.solved) {
        expect(n).toBe(1);
        expect(r.placement).toEqual(solution);
      }
      if (n > 1) expect(r.solved).toBe(false);
    }
  });

  it('gives up (solved: false) on a puzzle without solution', () => {
    const r = rate({ ...PUZ4, clues: [PUZ4.clues[0], { kind: 'onObject', object: 'rug' }, PUZ4.clues[2], PUZ4.clues[3]] });
    expect(r.solved).toBe(false);
    expect(r.placement).toBeNull();
  });
});
