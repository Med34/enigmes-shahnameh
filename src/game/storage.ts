// Saving to localStorage, in a versioned envelope { v: 1, data }. Anything unreadable reads as missing.
// When the backend fails (Safari private mode, full quota) the values live on in memory for the session.
import type { Level } from '../engine/types';

export interface Store {
  get<T>(key: string): T | null;
  set(key: string, v: unknown): void;
  remove(key: string): void;
}

const VERSION = 1;
const PREFIX = `esh:v${VERSION}:`;

export const KEYS = {
  current: (l: Level) => `${PREFIX}current:${l}`,
  ready: (l: Level) => `${PREFIX}ready:${l}`,
  stats: `${PREFIX}stats`,
};

function defaultBackend(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function unwrap(text: string | null): unknown {
  if (text === null) return null;
  try {
    const envelope: unknown = JSON.parse(text);
    if (typeof envelope === 'object' && envelope !== null && 'v' in envelope && envelope.v === VERSION && 'data' in envelope) {
      return envelope.data;
    }
  } catch {
    // damaged data reads as missing
  }
  return null;
}

export function createStore(backend: Storage | null = defaultBackend()): Store {
  // Everything written in this session, so a failing backend loses nothing until the page closes.
  const memory = new Map<string, string>();
  const attempt = <T>(f: (b: Storage) => T): T | null => {
    if (!backend) return null;
    try {
      return f(backend);
    } catch {
      return null;
    }
  };
  return {
    get<T>(key: string): T | null {
      const text = memory.has(key) ? memory.get(key)! : attempt((b) => b.getItem(key));
      return unwrap(text) as T | null;
    },
    set(key, v) {
      const text = JSON.stringify({ v: VERSION, data: v });
      memory.set(key, text);
      attempt((b) => b.setItem(key, text));
    },
    remove(key) {
      memory.delete(key);
      attempt((b) => b.removeItem(key));
    },
  };
}
