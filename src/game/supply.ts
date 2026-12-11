// Keeps one puzzle built ahead per level, saved in the store, so a new game starts at once.
import { givesAwayMurderer, holds } from '../engine/clues';
import { LEVELS } from '../engine/levels';
import type { Level, Puzzle } from '../engine/types';
import { KEYS, type Store } from './storage';

export type GenerateFn = (level: Level, seed: number) => Promise<Puzzle>;

function cryptoSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

export class PuzzleSupply {
  /** Builds ahead in progress, one per level at most. */
  private building = new Map<Level, Promise<void>>();

  constructor(
    private store: Store,
    private generate: GenerateFn,
    private randomSeed: () => number = cryptoSeed,
  ) {}

  /** The ready puzzle if there is one (removed from the reserve), else a fresh build. Always starts the next build ahead. */
  async take(level: Level): Promise<Puzzle> {
    let puzzle = this.ready(level);
    if (!puzzle && this.building.has(level)) {
      await this.building.get(level);
      puzzle = this.ready(level);
    }
    if (puzzle) this.store.remove(KEYS.ready(level));
    else puzzle = await this.generate(level, this.randomSeed());
    this.buildAhead(level);
    return puzzle;
  }

  /** Starts a build ahead for every level that has neither a ready puzzle nor a build in progress. */
  warmUp(): void {
    for (const level of Object.keys(LEVELS) as Level[]) this.buildAhead(level);
  }

  /**
   * The saved ready puzzle, unless an older version built it under rules that have changed since (a clue no
   * longer holds for its solution, or the testimonies give the murderer away): that one is thrown away.
   */
  private ready(level: Level): Puzzle | null {
    const p = this.store.get<Puzzle>(KEYS.ready(level));
    const current = (q: Puzzle) =>
      q.clues.every((clue, person) => holds(clue, person, q.solution, q.layout)) && !givesAwayMurderer(q.clues, q.victim);
    if (p && !current(p)) {
      this.store.remove(KEYS.ready(level));
      return null;
    }
    return p;
  }

  private buildAhead(level: Level): void {
    if (this.building.has(level) || this.ready(level)) return;
    const job = this.generate(level, this.randomSeed())
      .then(
        (p) => this.store.set(KEYS.ready(level), p),
        () => {}, // nothing saved: the next take builds in the foreground
      )
      .finally(() => this.building.delete(level));
    this.building.set(level, job);
  }
}
