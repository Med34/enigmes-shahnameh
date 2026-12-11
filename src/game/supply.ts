// Keeps one puzzle built ahead per level, saved in the store, so a new game starts at once.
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
    let puzzle = this.store.get<Puzzle>(KEYS.ready(level));
    if (!puzzle && this.building.has(level)) {
      await this.building.get(level);
      puzzle = this.store.get<Puzzle>(KEYS.ready(level));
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

  private buildAhead(level: Level): void {
    if (this.building.has(level) || this.store.get(KEYS.ready(level))) return;
    const job = this.generate(level, this.randomSeed())
      .then(
        (p) => this.store.set(KEYS.ready(level), p),
        () => {}, // nothing saved: the next take builds in the foreground
      )
      .finally(() => this.building.delete(level));
    this.building.set(level, job);
  }
}
