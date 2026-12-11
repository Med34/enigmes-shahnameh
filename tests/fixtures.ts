// Hand-checked 4×4 puzzle shared by the engine and game tests.
import type { Clue, Layout, Puzzle, PuzzleCore } from '../src/engine/types';

export const L4: Layout = {
  size: 4,
  placeId: 'test',
  roomOf: [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3],
  rooms: [
    { name: 'Hammam', inPhrase: 'dans le hammam' },
    { name: 'Jardin', inPhrase: 'dans le jardin' },
    { name: 'Bibliothèque', inPhrase: 'dans la bibliothèque' },
    { name: 'Écuries', inPhrase: 'dans les écuries' },
  ],
  objects: ['rug', null, null, 'pool', null, 'cushion', null, null, null, null, 'column', null, null, null, null, null],
};

/** p0 (0,0) rug · p1 (1,1) cushion · p2 (2,3) · p3 (3,2) */
export const SOL4 = [0, 5, 11, 14];

export const CLUES4: Clue[] = [
  { kind: 'onObject', object: 'rug' },
  { kind: 'onObject', object: 'cushion' },
  { kind: 'and', parts: [{ kind: 'inRoom', room: 3 }, { kind: 'besideObject', object: 'column' }] },
  { kind: 'direction', other: 2, dir: 'south' },
];

/** Unique solution SOL4; the victim is p1, the murderer p0. */
export const PUZ4: PuzzleCore = { layout: L4, victim: 1, clues: CLUES4 };

/** PUZ4 as a full puzzle, as the game and the supply see it. */
export const P4: Puzzle = {
  ...PUZ4,
  id: 'medium-0',
  seed: 0,
  level: 'medium',
  title: 'Test',
  people: ['a', 'b', 'c', 'd'],
  murderer: 0,
  solution: SOL4,
  rating: { solved: true, maxTier: 1, steps: 4 },
};
