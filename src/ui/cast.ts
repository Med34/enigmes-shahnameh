// The people of a puzzle as the screens show them.
import { CHARACTERS, faceUrl } from '../data/characters';
import type { Puzzle } from '../engine/types';

export interface Person {
  name: string;
  gender: 'm' | 'f';
  /** Face picture URL; empty for a character this version no longer has (old saved game). */
  face: string;
}

const BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));

export function castOf(puzzle: Puzzle): Person[] {
  return puzzle.people.map((id) => {
    const c = BY_ID.get(id);
    return { name: c?.name ?? id, gender: c?.gender ?? 'm', face: c ? faceUrl(id) : '' };
  });
}
