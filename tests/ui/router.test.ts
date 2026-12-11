import { expect, it } from 'vitest';
import { hrefOf, parseRoute } from '../../src/ui/router';

it('reads every screen from the hash', () => {
  expect(parseRoute('')).toEqual({ name: 'home' });
  expect(parseRoute('#/')).toEqual({ name: 'home' });
  expect(parseRoute('#/play/hard')).toEqual({ name: 'play', level: 'hard' });
  expect(parseRoute('#/stats')).toEqual({ name: 'stats' });
  expect(parseRoute('#/about')).toEqual({ name: 'about' });
  expect(parseRoute('#/bench')).toEqual({ name: 'bench' });
});

it('sends anything unknown home', () => {
  expect(parseRoute('#/play/easy')).toEqual({ name: 'home' });
  expect(parseRoute('#/nowhere')).toEqual({ name: 'home' });
});

it('writes the hash back', () => {
  for (const hash of ['#/', '#/play/expert', '#/stats', '#/about', '#/bench']) expect(hrefOf(parseRoute(hash))).toBe(hash);
});
