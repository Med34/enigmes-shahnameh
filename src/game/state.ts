// One game: the player's marks on a puzzle, and the actions that change them. `apply` is pure.
import { WALKABLE, type Puzzle } from '../engine/types';

export type Mode = 'place' | 'cross' | 'pencil' | 'accuse';

export interface GameState {
  puzzle: Puzzle;
  /** placements[person] = cell, or null while the person is in the reserve. */
  placements: (number | null)[];
  crosses: boolean[];
  /** pencil[cell] = people noted in the cell, in increasing order. */
  pencil: number[][];
  selected: number | null;
  mode: Mode;
  checks: number;
  /** People found misplaced by the last check (a person loses the flag when moved). */
  wrong: number[];
  elapsedMs: number;
  failedAccusation: boolean;
  outcome: 'playing' | 'won';
  /** Earlier boards, for undo. */
  history: Board[];
}

/** What undo takes back. Selection, mode, clock, checks and accusations are not part of it. */
type Board = Pick<GameState, 'placements' | 'crosses' | 'pencil' | 'wrong'>;

export type Action =
  | { type: 'select'; person: number }
  | { type: 'tapCell'; cell: number }
  | { type: 'longPressCell'; cell: number }
  | { type: 'tapPlaced'; person: number }
  | { type: 'setMode'; mode: Mode }
  | { type: 'undo' }
  | { type: 'verify' }
  | { type: 'accuse'; person: number }
  | { type: 'tick'; ms: number };

/** Undo steps kept (the game is saved with its history). */
const HISTORY_LIMIT = 200;

/** The actions that change the board, hence the ones undo takes back. */
const BOARD_ACTIONS: ReadonlySet<Action['type']> = new Set(['tapCell', 'longPressCell', 'tapPlaced']);

export function newGame(puzzle: Puzzle): GameState {
  const cells = puzzle.layout.size * puzzle.layout.size;
  return {
    puzzle,
    placements: puzzle.people.map(() => null),
    crosses: new Array<boolean>(cells).fill(false),
    pencil: Array.from({ length: cells }, () => []),
    selected: null,
    mode: 'place',
    checks: 0,
    wrong: [],
    elapsedMs: 0,
    failedAccusation: false,
    outcome: 'playing',
    history: [],
  };
}

export function allPlaced(s: GameState): boolean {
  return s.placements.every((cell) => cell !== null);
}

export function apply(s: GameState, a: Action): GameState {
  if (s.outcome === 'won') return s;
  if (a.type === 'tick') return { ...s, elapsedMs: s.elapsedMs + a.ms };
  if (a.type === 'undo') {
    const previous = s.history.at(-1);
    if (!previous) return s;
    return { ...s, ...previous, history: s.history.slice(0, -1) };
  }
  const next = step(s, a);
  if (next === s || !BOARD_ACTIONS.has(a.type)) return next;
  const board: Board = { placements: s.placements, crosses: s.crosses, pencil: s.pencil, wrong: s.wrong };
  return { ...next, history: [...s.history, board].slice(-HISTORY_LIMIT) };
}

/** The state after `a`, or `s` itself when `a` changes nothing. */
function step(s: GameState, a: Exclude<Action, { type: 'tick' | 'undo' }>): GameState {
  switch (a.type) {
    case 'select':
      return a.person === s.selected ? s : { ...s, selected: a.person };
    case 'setMode':
      return a.mode === s.mode ? s : { ...s, mode: a.mode };
    case 'longPressCell':
      return toggleCross(s, a.cell);
    case 'tapCell':
      if (s.mode === 'cross') return toggleCross(s, a.cell);
      if (s.mode === 'pencil') return toggleNote(s, a.cell);
      if (s.mode === 'place') return place(s, a.cell);
      return s;
    case 'tapPlaced':
      if (s.placements[a.person] === null) return s;
      return { ...s, ...moved(s, a.person, null), selected: a.person };
    case 'verify':
      return {
        ...s,
        checks: s.checks + 1,
        wrong: s.placements.flatMap((cell, p) => (cell !== null && cell !== s.puzzle.solution[p] ? [p] : [])),
      };
    case 'accuse': {
      if (!allPlaced(s)) return s;
      const solved = s.placements.every((cell, p) => cell === s.puzzle.solution[p]);
      if (solved && a.person === s.puzzle.murderer) return { ...s, outcome: 'won' };
      return { ...s, failedAccusation: true, mode: 'place' };
    }
  }
}

const isWalkable = (s: GameState, cell: number): boolean => {
  const o = s.puzzle.layout.objects[cell];
  return o === null || WALKABLE[o];
};

function place(s: GameState, cell: number): GameState {
  const person = s.selected;
  if (person === null || !isWalkable(s, cell) || s.placements[person] === cell) return s;
  const occupant = s.placements.indexOf(cell);
  let next = s;
  if (occupant >= 0) next = { ...next, ...moved(next, occupant, null) };
  return { ...next, ...moved(next, person, cell) };
}

/** Placements and flags after `person` moves to `cell` (null = back to the reserve). */
function moved(s: GameState, person: number, cell: number | null): Pick<GameState, 'placements' | 'wrong'> {
  const placements = [...s.placements];
  placements[person] = cell;
  return { placements, wrong: s.wrong.filter((p) => p !== person) };
}

function toggleCross(s: GameState, cell: number): GameState {
  if (!isWalkable(s, cell)) return s;
  const crosses = [...s.crosses];
  crosses[cell] = !crosses[cell];
  return { ...s, crosses };
}

function toggleNote(s: GameState, cell: number): GameState {
  const person = s.selected;
  if (person === null || !isWalkable(s, cell)) return s;
  const notes = s.pencil[cell];
  const pencil = [...s.pencil];
  pencil[cell] = notes.includes(person) ? notes.filter((p) => p !== person) : [...notes, person].sort((x, y) => x - y);
  return { ...s, pencil };
}
