import { describe, expect, it } from 'vitest';
import { allPlaced, apply, newGame, type GameState } from '../../src/game/state';
import { P4, SOL4 } from '../fixtures';

function placeAll(s: GameState, cells: (number | null)[]): GameState {
  cells.forEach((cell, person) => {
    if (cell !== null) s = apply(apply(s, { type: 'select', person }), { type: 'tapCell', cell });
  });
  return s;
}

describe('placing people', () => {
  it('places, moves, and sends the previous occupant back to the reserve', () => {
    let s = newGame(P4);
    s = apply(apply(s, { type: 'select', person: 2 }), { type: 'tapCell', cell: 11 });
    expect(s.placements[2]).toBe(11);
    s = apply(apply(s, { type: 'select', person: 2 }), { type: 'tapCell', cell: 14 });
    expect(s.placements[2]).toBe(14);
    s = apply(apply(s, { type: 'select', person: 3 }), { type: 'tapCell', cell: 14 });
    expect(s.placements[3]).toBe(14);
    expect(s.placements[2]).toBeNull();
  });

  it('refuses a blocked cell', () => {
    const s = apply(apply(newGame(P4), { type: 'select', person: 0 }), { type: 'tapCell', cell: 3 });
    expect(s.placements[0]).toBeNull();
  });

  it('does nothing on a cell when nobody is selected', () =>
    expect(apply(newGame(P4), { type: 'tapCell', cell: 0 }).placements).toEqual([null, null, null, null]));

  it('tapping a placed person sends them back to the reserve and selects them', () => {
    const s = apply(placeAll(newGame(P4), [0, null, null, null]), { type: 'tapPlaced', person: 0 });
    expect(s.placements[0]).toBeNull();
    expect(s.selected).toBe(0);
  });

  it('allPlaced only once everyone stands on the grid', () => {
    expect(allPlaced(placeAll(newGame(P4), [0, 5, 11, null]))).toBe(false);
    expect(allPlaced(placeAll(newGame(P4), SOL4))).toBe(true);
  });
});

describe('crosses and pencil notes', () => {
  it('cross mode toggles a cross; a long press does it in any mode', () => {
    let s = apply(apply(newGame(P4), { type: 'setMode', mode: 'cross' }), { type: 'tapCell', cell: 6 });
    expect(s.crosses[6]).toBe(true);
    s = apply(s, { type: 'tapCell', cell: 6 });
    expect(s.crosses[6]).toBe(false);
    s = apply(apply(s, { type: 'setMode', mode: 'place' }), { type: 'longPressCell', cell: 7 });
    expect(s.crosses[7]).toBe(true);
  });

  it('pencil mode adds or removes the selected person in the cell notes', () => {
    let s = apply(apply(newGame(P4), { type: 'setMode', mode: 'pencil' }), { type: 'select', person: 1 });
    s = apply(s, { type: 'tapCell', cell: 9 });
    expect(s.pencil[9]).toEqual([1]);
    expect(s.placements[1]).toBeNull();
    s = apply(s, { type: 'tapCell', cell: 9 });
    expect(s.pencil[9]).toEqual([]);
  });
});

describe('undo and time', () => {
  it('undo past the start breaks nothing', () =>
    expect(apply(newGame(P4), { type: 'undo' }).placements).toEqual([null, null, null, null]));

  it('undo restores the previous placement', () => {
    const s = placeAll(newGame(P4), [0, 5, null, null]);
    expect(apply(s, { type: 'undo' }).placements).toEqual([0, null, null, null]);
  });

  it('undo takes back board changes only: selections, modes and checks are skipped', () => {
    let s = placeAll(newGame(P4), [0, null, null, null]); // select 0, place 0
    s = apply(s, { type: 'select', person: 1 });
    s = apply(s, { type: 'setMode', mode: 'cross' });
    s = apply(s, { type: 'verify' });
    s = apply(s, { type: 'undo' });
    expect(s.placements[0]).toBeNull(); // one undo reaches the placement
    expect(s.selected).toBe(1); // and leaves the current selection and mode alone
    expect(s.mode).toBe('cross');
    expect(s.history).toEqual([]);
  });

  it('tick adds time without entering the history', () => {
    let s = placeAll(newGame(P4), [0, null, null, null]);
    s = apply(apply(s, { type: 'tick', ms: 1000 }), { type: 'tick', ms: 500 });
    expect(s.elapsedMs).toBe(1500);
    s = apply(s, { type: 'undo' });
    expect(s.placements[0]).toBeNull();
    expect(s.elapsedMs).toBe(1500);
  });
});

describe('verifying and accusing', () => {
  it('verify flags the misplaced people and counts', () => {
    const s = apply(placeAll(newGame(P4), [0, 5, 14, 11]), { type: 'verify' });
    expect([...s.wrong].sort()).toEqual([2, 3]);
    expect(s.checks).toBe(1);
  });

  it('moving a flagged person clears their flag', () => {
    let s = apply(placeAll(newGame(P4), [0, 5, 14, 11]), { type: 'verify' });
    s = apply(s, { type: 'tapPlaced', person: 2 });
    expect(s.wrong).toEqual([3]);
  });

  it('accusing before everyone is placed does nothing', () =>
    expect(apply(newGame(P4), { type: 'accuse', person: 0 }).outcome).toBe('playing'));

  it('wins only with the right grid and the right murderer', () => {
    expect(apply(placeAll(newGame(P4), SOL4), { type: 'accuse', person: 0 }).outcome).toBe('won');
    const bad = apply(apply(placeAll(newGame(P4), SOL4), { type: 'setMode', mode: 'accuse' }), { type: 'accuse', person: 2 });
    expect(bad.outcome).toBe('playing');
    expect(bad.failedAccusation).toBe(true);
    expect(bad.mode).toBe('place');
    const wrongGrid = apply(placeAll(newGame(P4), [0, 5, 14, 11]), { type: 'accuse', person: 0 });
    expect(wrongGrid.failedAccusation).toBe(true);
  });

  it('ignores every action once won', () => {
    const won = apply(placeAll(newGame(P4), SOL4), { type: 'accuse', person: 0 });
    expect(apply(won, { type: 'tapPlaced', person: 0 })).toBe(won);
    expect(apply(won, { type: 'tick', ms: 1000 })).toBe(won);
  });
});

it('a new game starts empty, in place mode', () => {
  const s = newGame(P4);
  expect(s).toMatchObject({ placements: [null, null, null, null], selected: null, mode: 'place', checks: 0, wrong: [],
    elapsedMs: 0, failedAccusation: false, outcome: 'playing', history: [] });
  expect(s.crosses).toHaveLength(16);
  expect(s.pencil).toHaveLength(16);
});
