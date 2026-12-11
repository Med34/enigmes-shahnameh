// Statistics per level: puzzles solved, best and total time, and the current streak of clean wins.

export interface LevelStats {
  solved: number;
  bestMs: number | null;
  totalMs: number;
  /** Wins in a row without a failed accusation. */
  streak: number;
}

export function emptyStats(): LevelStats {
  return { solved: 0, bestMs: null, totalMs: 0, streak: 0 };
}

/** `clean`: won without any failed accusation in that game. */
export function recordWin(s: LevelStats, ms: number, clean: boolean): LevelStats {
  return {
    solved: s.solved + 1,
    bestMs: s.bestMs === null ? ms : Math.min(s.bestMs, ms),
    totalMs: s.totalMs + ms,
    streak: clean ? s.streak + 1 : 0,
  };
}

export function recordFailedAccusation(s: LevelStats): LevelStats {
  return { ...s, streak: 0 };
}
