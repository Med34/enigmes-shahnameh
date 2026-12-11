// Page side of the generation worker: one shared worker, replies matched to requests by id.
import type { Level, Puzzle } from '../engine/types';
import type { GenerateReply } from './protocol';

let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, { resolve: (p: Puzzle) => void; reject: (e: Error) => void }>();

function getWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL('./generate.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = ({ data }: MessageEvent<GenerateReply>) => {
    const pending = waiting.get(data.id);
    if (!pending) return;
    waiting.delete(data.id);
    if (data.ok) pending.resolve(data.puzzle);
    else pending.reject(new Error(data.error));
  };
  // A worker that fails to load or crashes: fail what it held, start a new one next time.
  w.onerror = (e) => {
    e.preventDefault();
    for (const pending of waiting.values()) pending.reject(new Error(e.message || 'generation worker failed'));
    waiting.clear();
    w.terminate();
    if (worker === w) worker = null;
  };
  return (worker = w);
}

export function generateInWorker(level: Level, seed: number): Promise<Puzzle> {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    getWorker().postMessage({ id, level, seed });
  });
}
