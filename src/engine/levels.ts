// Grid size and accepted band of solver tiers (see logic.ts) for each level.
import type { Level } from './types';

export const LEVELS: Record<Level, { size: number; minTier: number; maxTier: number }> = {
  medium: { size: 6, minTier: 2, maxTier: 2 },
  hard: { size: 7, minTier: 3, maxTier: 3 },
  expert: { size: 9, minTier: 3, maxTier: 4 },
};
