import { expect, it } from 'vitest';
import { emptyStats, recordFailedAccusation, recordWin } from '../../src/game/stats';

it('counts wins and keeps the best time', () => {
  let st = recordWin(emptyStats(), 60_000, true);
  expect(st).toEqual({ solved: 1, bestMs: 60_000, totalMs: 60_000, streak: 1 });
  st = recordWin(st, 90_000, true);
  expect(st).toEqual({ solved: 2, bestMs: 60_000, totalMs: 150_000, streak: 2 });
});

it('a failed accusation resets the streak; a win that is not clean does not extend it', () => {
  let st = recordWin(emptyStats(), 60_000, true);
  st = recordFailedAccusation(st);
  expect(st.streak).toBe(0);
  st = recordWin(st, 50_000, false);
  expect(st.solved).toBe(2);
  expect(st.bestMs).toBe(50_000);
  expect(st.streak).toBe(0);
});

it('starts empty', () => expect(emptyStats()).toEqual({ solved: 0, bestMs: null, totalMs: 0, streak: 0 }));
