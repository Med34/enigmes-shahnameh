import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { beforeEach, expect, it, vi } from 'vitest';
import { CREDITS } from '../../src/data/credits';
import type { Level, Puzzle } from '../../src/engine/types';
import { apply, newGame } from '../../src/game/state';
import type { LevelStats } from '../../src/game/stats';
import { createStore, KEYS, type Store } from '../../src/game/storage';
import App from '../../src/ui/App.svelte';
import { P4, SOL4 } from '../fixtures';
import { fakeStorage } from '../helpers';

// P4 with real characters: Rostam (murderer, p0), Sohrab (victim, p1), Tahmineh (p2), Giv (p3).
const PUZ: Puzzle = { ...P4, people: ['rostam', 'sohrab', 'tahmineh', 'giv'] };
const NAMES = ['Rostam', 'Sohrab', 'Tahmineh', 'Giv'];

function fakeSupply(take: (level: Level) => Promise<Puzzle> = async () => PUZ) {
  return { take: vi.fn(take), warmUp: vi.fn() };
}

const stats = (store: Store) => store.get<Partial<Record<Level, LevelStats>>>(KEYS.stats) ?? {};

beforeEach(async () => {
  location.hash = '#/';
  await new Promise((r) => setTimeout(r, 0)); // let the hash change settle before the next render
});

function start(store: Store, supply = fakeSupply()) {
  return { ...render(App, { store, supply }), supply };
}

async function playMedium(r: ReturnType<typeof start>) {
  await fireEvent.click(r.getByRole('button', { name: 'Moyen 6×6' }));
  await waitFor(() => r.getByTestId('cell-0'));
}

async function solveAndAccuse(r: ReturnType<typeof start>, accused: number) {
  for (const [p, cell] of SOL4.entries()) {
    await fireEvent.click(r.getByLabelText(NAMES[p]));
    await fireEvent.pointerDown(r.getByTestId(`cell-${cell}`));
    await fireEvent.pointerUp(r.getByTestId(`cell-${cell}`));
  }
  await fireEvent.click(r.getByRole('button', { name: 'Accuser' }));
  await fireEvent.click(r.getByLabelText(NAMES[accused]));
}

it('warms the supply up at start', () => {
  expect(start(createStore(fakeStorage())).supply.warmUp).toHaveBeenCalled();
});

it('the level button brings a saved game back as it was', async () => {
  const store = createStore(fakeStorage());
  const saved = apply(apply(newGame(PUZ), { type: 'select', person: 2 }), { type: 'tapCell', cell: 11 });
  store.set(KEYS.current('medium'), saved);
  const r = start(store);
  await fireEvent.click(r.getByRole('button', { name: 'Moyen 6×6' }));
  await waitFor(() => expect(r.getByTestId('cell-11').querySelector('.tok')).not.toBeNull());
  expect(r.supply.take).not.toHaveBeenCalled();
});

it('« Nouvelle énigme » replaces the game in progress', async () => {
  const store = createStore(fakeStorage());
  const saved = apply(apply(newGame(PUZ), { type: 'select', person: 2 }), { type: 'tapCell', cell: 11 });
  store.set(KEYS.current('medium'), saved);
  const r = start(store);
  await fireEvent.click(r.getByRole('button', { name: 'Nouvelle énigme' }));
  await waitFor(() => r.getByTestId('cell-0'));
  expect(r.getByTestId('cell-11').querySelector('.tok')).toBeNull();
  expect(r.supply.take).toHaveBeenCalledTimes(1);
});

it('tells the player to wait while the first puzzle is being built', async () => {
  const r = start(createStore(fakeStorage()), fakeSupply(() => new Promise(() => {})));
  await fireEvent.click(r.getByRole('button', { name: 'Moyen 6×6' }));
  await waitFor(() => r.getByText("Le scribe prépare l'énigme…"));
});

it('a new game is saved at once, so it can be resumed', async () => {
  const store = createStore(fakeStorage());
  const r = start(store);
  await playMedium(r);
  expect(store.get(KEYS.current('medium'))).not.toBeNull();
});

it('winning records the stats, clears the saved game and shows the victory', async () => {
  const store = createStore(fakeStorage());
  const r = start(store);
  await playMedium(r);
  await solveAndAccuse(r, 0);
  await waitFor(() => r.getByText('Victoire'));
  expect(stats(store).medium!.solved).toBe(1);
  expect(stats(store).medium!.streak).toBe(1);
  expect(store.get(KEYS.current('medium'))).toBeNull();
});

it('a wrong accusation resets the streak at once', async () => {
  const store = createStore(fakeStorage());
  store.set(KEYS.stats, { medium: { solved: 2, bestMs: 60_000, totalMs: 150_000, streak: 2 } });
  const r = start(store);
  await playMedium(r);
  await solveAndAccuse(r, 3);
  expect(stats(store).medium!.streak).toBe(0);
  expect(stats(store).medium!.solved).toBe(2);
});

it('the stats page shows solved games, best and mean time, and the streak', async () => {
  const store = createStore(fakeStorage());
  store.set(KEYS.stats, { medium: { solved: 2, bestMs: 60_000, totalMs: 150_000, streak: 1 } });
  location.hash = '#/stats';
  const r = start(store);
  const row = r.getByTestId('stats-medium');
  expect(row.textContent).toContain('2');
  expect(row.textContent).toContain('01:00');
  expect(row.textContent).toContain('01:15');
});

it('the about page cites every credit', () => {
  location.hash = '#/about';
  const r = start(createStore(fakeStorage()));
  for (const c of CREDITS) expect(r.container.textContent).toContain(c.title);
});

it('leaving a game keeps every move and the time played so far', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  try {
    const store = createStore(fakeStorage());
    const r = start(store);
    await playMedium(r);
    await fireEvent.click(r.getByLabelText('Tahmineh'));
    await fireEvent.pointerDown(r.getByTestId('cell-11'));
    await fireEvent.pointerUp(r.getByTestId('cell-11'));
    await vi.advanceTimersByTimeAsync(3000);
    location.hash = '#/';
    await waitFor(() => r.getByText(/partie en cours/));
    await fireEvent.click(r.getByRole('button', { name: 'Moyen 6×6' }));
    await waitFor(() => expect(r.getByTestId('cell-11').querySelector('.tok')).not.toBeNull());
    expect(r.getByText('00:03')).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});
