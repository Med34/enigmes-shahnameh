// Shared engine types. The engine is pure TypeScript: no DOM access, so it runs in a Web Worker and under Node.

export type Level = 'medium' | 'hard' | 'expert';

export type ObjectKind = 'rug' | 'cushion' | 'pool' | 'column' | 'cypress' | 'altar';

/** Objects a person can stand on (rug, cushion); the others block their cell. */
export const WALKABLE: Record<ObjectKind, boolean> = {
  rug: true,
  cushion: true,
  pool: false,
  column: false,
  cypress: false,
  altar: false,
};

export type WalkableObject = 'rug' | 'cushion';

/** A room. `inPhrase` is the French locative used in clues, e.g. { name: 'Hammam', inPhrase: 'dans le hammam' }. */
export interface Room {
  name: string;
  inPhrase: string;
}

/** A floor plan. Cell index = row * size + col. */
export interface Layout {
  size: number;
  placeId: string;
  roomOf: number[];
  rooms: Room[];
  objects: (ObjectKind | null)[];
}

export type Dir = 'north' | 'south' | 'east' | 'west';

export type Clue =
  | { kind: 'inRoom' | 'notInRoom'; room: number }
  | { kind: 'onObject' | 'notOnObject'; object: WalkableObject }
  | { kind: 'besideObject'; object: ObjectKind }
  | { kind: 'sameRoomAs' | 'notSameRoomAs'; other: number }
  | { kind: 'direction'; other: number; dir: Dir }
  | { kind: 'alone' | 'corner' | 'edge' }
  | { kind: 'and'; parts: [Clue, Clue] };

/** The logical content of a puzzle: person i gives clues[i]. */
export interface PuzzleCore {
  layout: Layout;
  victim: number;
  clues: Clue[];
}

/** How hard a puzzle is for the human-style solver: the highest technique tier it needed. */
export interface Rating {
  solved: boolean;
  maxTier: 0 | 1 | 2 | 3 | 4;
  steps: number;
}

export interface Puzzle extends PuzzleCore {
  id: string;
  seed: number;
  level: Level;
  title: string;
  /** Character ids, one per person. */
  people: string[];
  murderer: number;
  /** solution[i] = cell of person i. */
  solution: number[];
  rating: Rating;
}
