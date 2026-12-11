import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/engine/rng';

describe('createRng', () => {
  it('replays the same sequence for the same seed', () => {
    const a = createRng(42), b = createRng(42);
    expect([a.next(), a.next(), a.int(9)]).toEqual([b.next(), b.next(), b.int(9)]);
  });

  it('gives different sequences for different seeds', () => {
    const a = createRng(1), b = createRng(2);
    expect([a.next(), a.next()]).not.toEqual([b.next(), b.next()]);
  });

  it('int stays within [0, n)', () => {
    const r = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(7);
      expect(Number.isInteger(v) && v >= 0 && v < 7).toBe(true);
    }
  });

  it('shuffle returns a permutation of its input', () => {
    const r = createRng(3);
    const a = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...a].sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
