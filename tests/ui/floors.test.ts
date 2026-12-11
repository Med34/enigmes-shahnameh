import { expect, it } from 'vitest';
import { PLACES } from '../../src/engine/places';
import { floorPattern } from '../../src/ui/floorArt';
import { FLOOR_OF, FLOORS, floorOf } from '../../src/ui/floors';
import { ROOM_COLOURS, roomColour } from '../../src/ui/palette';

const FLOOR_NAMES = new Set(Object.keys(FLOOR_OF));

it('every room of every place has its own floor entry', () => {
  for (const place of PLACES) for (const room of place.rooms) expect(FLOOR_NAMES.has(room.name), room.name).toBe(true);
});

it('picks the floor from the room name', () => {
  expect(['Verger', 'Potager', 'Cour', 'Salle du trône', 'Hammam', 'Grotte', 'Écuries', 'Dortoir', 'Cuisines'].map(floorOf)).toEqual([
    'grass',
    'earth',
    'flagstone',
    'tiles',
    'mosaic',
    'rock',
    'straw',
    'carpet',
    'brick',
  ]);
});

it('an unknown room gets flagstones', () => expect(floorOf('Salle inconnue')).toBe('flagstone'));

it('has eight room colours with distinct bands, wrapping after eight', () => {
  expect(new Set(ROOM_COLOURS.map((c) => c.band)).size).toBe(8);
  expect(roomColour(8)).toEqual(roomColour(0));
});

it('draws every floor, the same way each time', () => {
  for (const f of FLOORS) {
    const a = floorPattern(f, ROOM_COLOURS[0]);
    expect(a.width, f).toBeGreaterThan(0);
    expect(a.body.length, f).toBeGreaterThan(50);
    expect(floorPattern(f, ROOM_COLOURS[0])).toEqual(a);
  }
});

it('tints grass, flagstone, tiles, carpet and brick with the room colour, not the others', () => {
  const tinted = FLOORS.filter((f) => floorPattern(f, ROOM_COLOURS[0]).body !== floorPattern(f, ROOM_COLOURS[3]).body);
  expect(tinted).toEqual(['grass', 'flagstone', 'tiles', 'carpet', 'brick']);
});

it('no place has more than three rooms with the same floor', () => {
  for (const place of PLACES) {
    const count = new Map<string, number>();
    for (const room of place.rooms) count.set(floorOf(room.name), (count.get(floorOf(room.name)) ?? 0) + 1);
    for (const [floor, k] of count) expect(k, `${place.id}: ${floor}`).toBeLessThanOrEqual(3);
  }
});
