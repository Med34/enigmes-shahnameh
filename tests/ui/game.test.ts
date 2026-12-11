import { fireEvent, render } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';
import { CHARACTERS } from '../../src/data/characters';
import { clueText } from '../../src/engine/clues';
import type { Puzzle } from '../../src/engine/types';
import type { GameState } from '../../src/game/state';
import Game from '../../src/ui/Game.svelte';
import { CLUES4, L4, P4, SOL4 } from '../fixtures';

// P4 with real characters: Rostam (murderer, p0), Sohrab (victim, p1), Tahmineh (p2), Giv (p3).
const PUZ: Puzzle = { ...P4, people: ['rostam', 'sohrab', 'tahmineh', 'giv'] };
const NAMES = ['Rostam', 'Sohrab', 'Tahmineh', 'Giv'];

afterEach(() => vi.useRealTimers());

async function tap(el: HTMLElement) {
  await fireEvent.pointerDown(el);
  await fireEvent.pointerUp(el);
}

function setup(initial: GameState | null = null) {
  const onchange = vi.fn();
  const onwin = vi.fn();
  const r = render(Game, { puzzle: PUZ, initial, onchange, onwin });
  return { ...r, onchange, onwin };
}

async function placeAll(r: ReturnType<typeof setup>, cells: number[]) {
  for (const [p, cell] of cells.entries()) {
    await fireEvent.click(r.getByLabelText(NAMES[p]));
    await tap(r.getByTestId(`cell-${cell}`));
  }
}

const button = (r: ReturnType<typeof setup>, name: string) => r.getByRole('button', { name }) as HTMLButtonElement;

it('shows the place and asks who killed the victim', () => {
  const r = setup();
  expect(r.getByText('Test')).toBeTruthy();
  expect(r.getByText('Qui a tué Sohrab ?')).toBeTruthy();
});

it('shows a compass rose with the north at the top', () => {
  const r = setup();
  const rose = r.getByRole('img', { name: 'Rose des vents : le nord est en haut' });
  expect([...rose.querySelectorAll('text')].map((t) => t.textContent).sort()).toEqual(['E', 'N', 'O', 'S']);
});

it('tapping a portrait then a cell places the person', async () => {
  const r = setup();
  await fireEvent.click(r.getByLabelText('Tahmineh'));
  await tap(r.getByTestId('cell-11'));
  expect(r.getByTestId('cell-11').querySelector('.tok')).not.toBeNull();
  expect(r.getByLabelText('Tahmineh').classList.contains('used')).toBe(true);
});

it('tapping a placed person takes them back', async () => {
  const r = setup();
  await fireEvent.click(r.getByLabelText('Tahmineh'));
  await tap(r.getByTestId('cell-11'));
  await tap(r.getByTestId('cell-11'));
  expect(r.getByTestId('cell-11').querySelector('.tok')).toBeNull();
  expect(r.getByLabelText('Tahmineh').classList.contains('used')).toBe(false);
});

it('a long press crosses the cell', async () => {
  vi.useFakeTimers();
  const r = setup();
  const cell = r.getByTestId('cell-2');
  await fireEvent.pointerDown(cell);
  await vi.advanceTimersByTimeAsync(450);
  await fireEvent.pointerUp(cell);
  expect(cell.textContent).toContain('×');
});

it('Accuser stays disabled until everyone is placed', () => {
  expect(button(setup(), 'Accuser').disabled).toBe(true);
});

it('tapping a portrait shows their testimony', async () => {
  const r = setup();
  await fireEvent.click(r.getByLabelText('Tahmineh'));
  const ctx = {
    layout: L4,
    names: NAMES,
    genders: PUZ.people.map((id) => CHARACTERS.find((c) => c.id === id)!.gender),
    victim: 1,
  };
  expect(r.getByTestId('drawer').textContent).toContain(clueText(CLUES4[2], 2, ctx));
});

it('Vérifier rings the misplaced people until the next action', async () => {
  const r = setup();
  await placeAll(r, [0, 5, 14, 11]); // Tahmineh and Giv swapped
  await fireEvent.click(button(r, 'Vérifier'));
  const ringed = () => [...r.container.querySelectorAll('.cell .tok.wrong')].map((t) => t.closest('.cell')!.getAttribute('data-testid'));
  expect(ringed().sort()).toEqual(['cell-11', 'cell-14']);
  await fireEvent.click(button(r, 'Barrer'));
  expect(ringed()).toEqual([]);
});

it('accusing: the victim cannot be picked, and the right verdict wins', async () => {
  const r = setup();
  await placeAll(r, SOL4);
  await fireEvent.click(button(r, 'Accuser'));
  expect(r.getByText('Désigne le coupable')).toBeTruthy();
  expect((r.getByLabelText('Sohrab') as HTMLButtonElement).disabled).toBe(true);
  await fireEvent.click(r.getByLabelText('Rostam'));
  expect(r.onwin).toHaveBeenCalledTimes(1);
  expect(r.onwin.mock.calls[0][0].outcome).toBe('won');
});

it('a wrong accusation says so for 3 s, and the game goes on', async () => {
  vi.useFakeTimers();
  const r = setup();
  await placeAll(r, SOL4);
  await fireEvent.click(button(r, 'Accuser'));
  await fireEvent.click(r.getByLabelText('Giv'));
  expect(r.getByText('Ton enquête comporte des erreurs')).toBeTruthy();
  expect(r.onwin).not.toHaveBeenCalled();
  expect(r.queryByText('Désigne le coupable')).toBeNull();
  await vi.advanceTimersByTimeAsync(3100);
  expect(r.queryByText('Ton enquête comporte des erreurs')).toBeNull();
});

it('every action reports the new state; the clock ticks each second and pauses while hidden', async () => {
  vi.useFakeTimers();
  const r = setup();
  await fireEvent.click(r.getByLabelText('Giv'));
  expect(r.onchange).toHaveBeenLastCalledWith(expect.objectContaining({ selected: 3 }));
  await vi.advanceTimersByTimeAsync(3000);
  expect(r.onchange.mock.lastCall![0].elapsedMs).toBe(3000);
  expect(r.getByText('00:03')).toBeTruthy();
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(5000);
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(1000);
  expect(r.onchange.mock.lastCall![0].elapsedMs).toBe(4000);
  delete (document as { hidden?: boolean }).hidden;
});

it('resumes a saved game', () => {
  const saved: GameState = { ...newSaved(), placements: [0, null, null, null], elapsedMs: 65_000 };
  const r = setup(saved);
  expect(r.getByTestId('cell-0').querySelector('.tok')).not.toBeNull();
  expect(r.getByText('01:05')).toBeTruthy();
});

function newSaved(): GameState {
  return {
    puzzle: PUZ,
    placements: [null, null, null, null],
    crosses: new Array(16).fill(false),
    pencil: Array.from({ length: 16 }, () => []),
    selected: null,
    mode: 'place',
    checks: 0,
    wrong: [],
    elapsedMs: 0,
    failedAccusation: false,
    outcome: 'playing',
    history: [],
  };
}
