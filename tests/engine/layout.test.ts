import { describe, expect, it } from 'vitest';
import { generateLayout } from '../../src/engine/layout';
import { PLACES } from '../../src/engine/places';
import { createRng } from '../../src/engine/rng';
import { cellsOf, colCells, isConnected, isWalkable, rowCells } from '../helpers';

describe('PLACES', () => {
  it('has 5 places, each with at least 8 uniquely named rooms', () => {
    expect(PLACES).toHaveLength(5);
    for (const p of PLACES) {
      expect(p.rooms.length).toBeGreaterThanOrEqual(8);
      expect(new Set(p.rooms.map((r) => r.name)).size).toBe(p.rooms.length);
      for (const r of p.rooms) expect(r.inPhrase).toMatch(/^(dans|au|aux|à|sur|sous|chez) /);
    }
  });
});

describe('generateLayout', () => {
  it('is deterministic', () =>
    expect(generateLayout(createRng(42), 9, PLACES[0])).toEqual(generateLayout(createRng(42), 9, PLACES[0])));

  it.each([6, 7, 9])('makes size-1 connected, named rooms of at least 3 cells (%i)', (size) => {
    for (let seed = 1; seed <= 50; seed++) {
      const l = generateLayout(createRng(seed), size, PLACES[seed % PLACES.length]);
      expect(l.size).toBe(size);
      expect(l.rooms).toHaveLength(size - 1);
      expect(new Set(l.rooms.map((r) => r.name)).size).toBe(size - 1);
      expect(l.roomOf).toHaveLength(size * size);
      expect(l.objects).toHaveLength(size * size);
      for (let k = 0; k < size - 1; k++) {
        expect(cellsOf(l, k).length).toBeGreaterThanOrEqual(3);
        expect(isConnected(l, k)).toBe(true);
      }
      for (let i = 0; i < size; i++) {
        // every row and every column has at least 2 walkable cells
        expect(rowCells(l, i).filter((c) => isWalkable(l, c)).length).toBeGreaterThanOrEqual(2);
        expect(colCells(l, i).filter((c) => isWalkable(l, c)).length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('puts objects on about a quarter of the cells, both walkable and blocking', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const l = generateLayout(createRng(seed), 9, PLACES[seed % PLACES.length]);
      const objects = l.objects.filter((o) => o !== null);
      expect(objects.length).toBeGreaterThanOrEqual(15);
      expect(objects.length).toBeLessThanOrEqual(25);
      expect(objects.some((o) => o === 'rug' || o === 'cushion')).toBe(true);
      expect(objects.some((o) => o !== 'rug' && o !== 'cushion')).toBe(true);
    }
  });
});
