import { render } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import type { Puzzle } from '../../src/engine/types';
import { floorOf } from '../../src/ui/floors';
import Game from '../../src/ui/Game.svelte';
import { roomColour } from '../../src/ui/palette';
import { P4 } from '../fixtures';

// P4 with real characters; its rooms are Hammam, Jardin, Bibliothèque and Écuries.
const PUZ: Puzzle = { ...P4, people: ['rostam', 'sohrab', 'tahmineh', 'giv'] };

const withFirstRoomNamed = (name: string): Puzzle => ({
  ...PUZ,
  layout: { ...PUZ.layout, rooms: PUZ.layout.rooms.map((x, k) => (k === 0 ? { ...x, name } : x)) },
});

it('defines one floor pattern per room, from the room names', () => {
  render(Game, { puzzle: PUZ });
  const floors = [...document.querySelectorAll('pattern[id^="floor-"]')].map((p) => (p as HTMLElement).dataset.floor);
  expect(floors).toEqual(PUZ.layout.rooms.map((r) => floorOf(r.name)));
  expect(floors.slice(0, 3)).toEqual(['mosaic', 'grass', 'carpet']);
});

it('paints each cell with its room floor, in one continuous drawing', () => {
  const r = render(Game, { puzzle: PUZ });
  const rect = r.getByTestId('cell-6').querySelector('svg.floor rect')!; // row 1, col 2, room 1
  expect(rect.getAttribute('fill')).toBe('url(#floor-1)');
  expect([rect.getAttribute('x'), rect.getAttribute('y')]).toEqual(['200', '100']);
});

/** The rgb() form jsdom gives colours set through the style attribute. */
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

it('edges each room with its band colour over a gold line', () => {
  const r = render(Game, { puzzle: PUZ });
  const band = r.getByTestId('cell-0').querySelector('.band')!.getAttribute('style')!;
  expect(band).toContain(rgb(roomColour(0).band));
  expect(band).toContain(rgb('#e1b552'));
});

it('shows a floor sample for each room in the legend', () => {
  const r = render(Game, { puzzle: PUZ });
  const item = r.getByText('Jardin').closest('.legend span')!;
  expect(item.querySelector('rect')!.getAttribute('fill')).toBe('url(#floor-1)');
});

it('a room with an unknown name gets flagstones', () => {
  render(Game, { puzzle: withFirstRoomNamed('Salle inconnue') });
  expect((document.getElementById('floor-0') as HTMLElement).dataset.floor).toBe('flagstone');
});

it('never puts a room name into the pattern markup', () => {
  render(Game, { puzzle: withFirstRoomNamed('<img src=x onerror=alert(1)>') });
  expect(document.querySelector('.floor-defs')).not.toBeNull();
  expect(document.querySelector('.floor-defs img')).toBeNull(); // an <img> would break out of the <svg>, so look in the wrapper
});

it('loads the drawn objects', () => {
  render(Game, { puzzle: PUZ });
  for (const kind of ['rug', 'cushion', 'pool', 'column', 'cypress', 'altar']) expect(document.getElementById(`s-${kind}`), kind).not.toBeNull();
  expect(document.getElementById('g-cushshine')).not.toBeNull(); // only the drawn set has it
});
