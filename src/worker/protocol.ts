// Messages between the page and the generation worker.
import type { Level, Puzzle } from '../engine/types';

export interface GenerateRequest {
  id: number;
  level: Level;
  seed: number;
}

export type GenerateReply = { id: number; ok: true; puzzle: Puzzle } | { id: number; ok: false; error: string };
