import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS, CHARACTERS, faceUrl } from '../../src/data/characters';
import { CREDITS, FOLIOS, folioUrl } from '../../src/data/credits';

const names = (paths: Record<string, unknown>) => new Set(Object.keys(paths).map((p) => p.split('/').pop()));
const FACE_FILES = names(import.meta.glob('../../src/assets/faces/*.jpg'));
const FOLIO_FILES = names(import.meta.glob('../../src/assets/folios/*.jpg'));

describe('characters', () => {
  it('has at least 30 characters with unique ids, listed in CHARACTER_IDS', () => {
    expect(CHARACTERS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(CHARACTERS.length);
    expect(CHARACTER_IDS).toEqual(CHARACTERS.map((c) => c.id));
  });

  it('gives each a gender and a non-empty French name', () => {
    for (const c of CHARACTERS) {
      expect(['m', 'f']).toContain(c.gender);
      expect(c.name.trim()).toBe(c.name);
      expect(c.name).toMatch(/^[A-ZÀ-Ý][\p{L} '-]*$/u);
    }
  });

  it('has a face picture for each, with a URL', () => {
    for (const c of CHARACTERS) {
      expect(FACE_FILES.has(c.face), c.face).toBe(true);
      expect(faceUrl(c.id)).toContain(c.face.replace(/\.jpg$/, ''));
    }
  });

  it('leaves Akvan out (a div, not a suspect)', () => expect(CHARACTER_IDS).not.toContain('akvan'));
});

describe('manuscript pages and credits', () => {
  it('has at least 3 pages, each with its file and a caption', () => {
    expect(FOLIOS.length).toBeGreaterThanOrEqual(3);
    for (const f of FOLIOS) {
      expect(FOLIO_FILES.has(f.file), f.file).toBe(true);
      expect(f.caption.length).toBeGreaterThan(0);
      expect(folioUrl(f.file)).toContain(f.file.replace('.jpg', ''));
    }
    expect(() => folioUrl('missing.jpg')).toThrow();
  });

  it('credits every source: the portraits (Commons) and each page (Met)', () => {
    expect(CREDITS.some((c) => c.source === 'Wikimedia Commons')).toBe(true);
    for (const f of FOLIOS) expect(CREDITS.some((c) => c.source === 'Metropolitan Museum of Art' && c.title === f.caption)).toBe(true);
    for (const c of CREDITS) {
      expect(['Domaine public', 'CC0']).toContain(c.license);
      expect(c.url).toMatch(/^https:\/\//);
    }
  });
});
