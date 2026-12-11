import { expect, it, vi } from 'vitest';
import type { Level, Puzzle } from '../../src/engine/types';
import { createStore, KEYS } from '../../src/game/storage';
import { PuzzleSupply } from '../../src/game/supply';
import { P4 } from '../fixtures';
import { fakeStorage } from '../helpers';

const flush = () => new Promise((r) => setTimeout(r, 0));

/** A generate function whose builds the test settles by hand. */
function controlled() {
  const jobs: { level: Level; seed: number; resolve: (p: Puzzle) => void; reject: (e: unknown) => void }[] = [];
  const gen = vi.fn(
    (level: Level, seed: number) => new Promise<Puzzle>((resolve, reject) => jobs.push({ level, seed, resolve, reject })),
  );
  return { gen, jobs };
}

it('hands over the ready puzzle at once, then builds the next one', async () => {
  const store = createStore(fakeStorage());
  store.set(KEYS.ready('medium'), P4);
  const gen = vi.fn(async () => ({ ...P4, id: 'next' }));
  const s = new PuzzleSupply(store, gen, () => 9);
  expect((await s.take('medium')).id).toBe(P4.id);
  await flush();
  expect(gen).toHaveBeenCalledWith('medium', 9);
  expect(store.get<Puzzle>(KEYS.ready('medium'))!.id).toBe('next');
});

it('with nothing ready, builds one and waits for it', async () => {
  const s = new PuzzleSupply(createStore(fakeStorage()), async () => P4, () => 1);
  expect((await s.take('expert')).id).toBe(P4.id);
});

it('warmUp never starts two builds for the same level', () => {
  const gen = vi.fn(() => new Promise<Puzzle>(() => {}));
  const s = new PuzzleSupply(createStore(fakeStorage()), gen);
  s.warmUp();
  s.warmUp();
  expect(gen).toHaveBeenCalledTimes(3);
});

it('take waits for a build already under way instead of starting another', async () => {
  const store = createStore(fakeStorage());
  const { gen, jobs } = controlled();
  const s = new PuzzleSupply(store, gen, () => 5);
  s.warmUp();
  const taken = s.take('hard');
  await flush();
  expect(gen).toHaveBeenCalledTimes(3);
  jobs.find((j) => j.level === 'hard')!.resolve({ ...P4, id: 'warm' });
  expect((await taken).id).toBe('warm');
  expect(store.get(KEYS.ready('hard'))).toBeNull(); // handed over, not left in the reserve
  expect(gen).toHaveBeenCalledTimes(4); // and the next one is on its way
});

it('a failed background build leaves no reserve, and the next take builds again', async () => {
  const store = createStore(fakeStorage());
  const { gen, jobs } = controlled();
  const s = new PuzzleSupply(store, gen, () => 5);
  s.warmUp();
  jobs.find((j) => j.level === 'medium')!.reject(new Error('worker crashed'));
  await flush();
  expect(store.get(KEYS.ready('medium'))).toBeNull();
  const taken = s.take('medium');
  await flush();
  expect(gen).toHaveBeenCalledTimes(4);
  jobs[3].resolve({ ...P4, id: 'fresh' });
  expect((await taken).id).toBe('fresh');
});

it('drops a ready puzzle whose clues no longer hold (built by an older version) and builds a fresh one', async () => {
  const store = createStore(fakeStorage());
  const stale: Puzzle = { ...P4, id: 'stale', clues: P4.clues.map((c, i) => (i === 2 ? { kind: 'inRoom', room: 0 } : c)) };
  store.set(KEYS.ready('medium'), stale);
  const s = new PuzzleSupply(store, async () => ({ ...P4, id: 'fresh' }), () => 1);
  expect((await s.take('medium')).id).toBe('fresh');
});

it('warmUp replaces a stale ready puzzle', async () => {
  const store = createStore(fakeStorage());
  const stale: Puzzle = { ...P4, id: 'stale', clues: P4.clues.map((c, i) => (i === 2 ? { kind: 'inRoom', room: 0 } : c)) };
  store.set(KEYS.ready('medium'), stale);
  new PuzzleSupply(store, async () => ({ ...P4, id: 'fresh' }), () => 1).warmUp();
  await flush();
  expect(store.get<Puzzle>(KEYS.ready('medium'))!.id).toBe('fresh');
});

it('drops a ready puzzle whose clues name the murderer', async () => {
  const store = createStore(fakeStorage());
  // In P4 the victim (p1) and the murderer (p0) share room 0: « dans la même pièce que » gives the murderer away.
  const naming: Puzzle = { ...P4, id: 'naming', clues: P4.clues.map((c, i) => (i === 1 ? { kind: 'sameRoomAs', other: 0 } : c)) };
  store.set(KEYS.ready('medium'), naming);
  const s = new PuzzleSupply(store, async () => ({ ...P4, id: 'fresh' }), () => 1);
  expect((await s.take('medium')).id).toBe('fresh');
});

it('drops a ready puzzle where a suspect names the room the victim names', async () => {
  const store = createStore(fakeStorage());
  // P4: victim p1 and murderer p0 are both in room 0.
  const clues = P4.clues.map((c, i) => (i === 0 || i === 1 ? { kind: 'inRoom' as const, room: 0 } : c));
  store.set(KEYS.ready('medium'), { ...P4, id: 'naming', clues });
  const s = new PuzzleSupply(store, async () => ({ ...P4, id: 'fresh' }), () => 1);
  expect((await s.take('medium')).id).toBe('fresh');
});
