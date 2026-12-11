// Builds puzzles off the main thread, one request at a time.
import { CHARACTER_IDS } from '../data/characters';
import { generatePuzzle } from '../engine/generator';
import type { GenerateReply, GenerateRequest } from './protocol';

// The app is typed against the DOM library; this is the part of the worker scope we use.
const scope = self as unknown as {
  onmessage: ((e: MessageEvent<GenerateRequest>) => void) | null;
  postMessage(reply: GenerateReply): void;
};

scope.onmessage = ({ data: { id, level, seed } }) => {
  try {
    scope.postMessage({ id, ok: true, puzzle: generatePuzzle(level, seed, CHARACTER_IDS) });
  } catch (err) {
    scope.postMessage({ id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
