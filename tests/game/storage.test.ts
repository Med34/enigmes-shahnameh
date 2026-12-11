import { expect, it } from 'vitest';
import { createStore, KEYS } from '../../src/game/storage';

function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

it('round-trips a value in a versioned envelope', () => {
  const mem = fakeStorage();
  const st = createStore(mem);
  const value = { placements: [0, 5, null, null], elapsedMs: 1234 };
  st.set(KEYS.current('medium'), value);
  expect(st.get(KEYS.current('medium'))).toEqual(value);
  expect(JSON.parse(mem.getItem(KEYS.current('medium'))!)).toEqual({ v: 1, data: value });
  st.remove(KEYS.current('medium'));
  expect(st.get(KEYS.current('medium'))).toBeNull();
});

it('reads damaged or foreign data as missing', () => {
  const mem = fakeStorage();
  const st = createStore(mem);
  mem.setItem(KEYS.stats, '{not json');
  expect(st.get(KEYS.stats)).toBeNull();
  mem.setItem('esh:v1:x', JSON.stringify({ v: 0, data: 1 }));
  expect(st.get('esh:v1:x')).toBeNull();
  mem.setItem('esh:v1:y', JSON.stringify(42));
  expect(st.get('esh:v1:y')).toBeNull();
});

it('falls back to memory when the backend throws (private mode, quota)', () => {
  const broken = createStore({
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('quota');
    },
    removeItem() {
      throw new Error('denied');
    },
  } as unknown as Storage);
  broken.set('k', 1);
  expect(broken.get('k')).toBe(1);
  broken.remove('k');
  expect(broken.get('k')).toBeNull();
});

it('works without any backend', () => {
  const st = createStore(null);
  st.set('k', { a: 1 });
  expect(st.get('k')).toEqual({ a: 1 });
});

it('names its keys per level, under the esh:v1: prefix', () => {
  expect(KEYS.current('hard')).toBe('esh:v1:current:hard');
  expect(KEYS.ready('expert')).toBe('esh:v1:ready:expert');
  expect(KEYS.stats).toBe('esh:v1:stats');
});
