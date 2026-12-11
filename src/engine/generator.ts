// Puzzle generator. A secret solution is drawn first; every person then gets one true clue. The draft is made
// unique (repair), then the clues are weakened while the puzzle stays unique, solvable without guessing and no
// harder than the level allows. Only puzzles whose rating falls in the level's tier band are returned.
import { givesAwayMurderer, holds, namesMurderer, trueClues } from './clues';
import { countSolutions, findSolutions } from './exact';
import { generateLayout } from './layout';
import { LEVELS } from './levels';
import { rate } from './logic';
import { PLACES } from './places';
import { createRng, type Rng } from './rng';
import { WALKABLE, type Clue, type Layout, type Level, type Puzzle, type PuzzleCore, type Rating } from './types';

/** After this many attempts, the lower end of the tier band drops by one, so generation always ends. */
const WIDEN_EVERY = 400;
/** Clue replacements tried on a draft with several solutions before drawing a new one. */
const MAX_REPAIRS = 1;

export function generatePuzzle(level: Level, seed: number, characterIds: string[]): Puzzle {
  const { size, minTier, maxTier } = LEVELS[level];
  const rng = createRng(seed);
  for (let attempt = 1; ; attempt++) {
    const lo = Math.max(0, minTier - Math.floor((attempt - 1) / WIDEN_EVERY));
    const place = rng.pick(PLACES);
    const layout = generateLayout(rng, size, place);
    const solution = randomSolution(rng, layout);
    if (!solution) continue;
    const victim = pickVictim(rng, layout, solution);
    if (victim < 0) continue;
    const made = makeClues(rng, layout, victim, solution, maxTier);
    if (!made || made.rating.maxTier < lo) continue;
    const murderer = solution.findIndex(
      (cell, i) => i !== victim && layout.roomOf[cell] === layout.roomOf[solution[victim]],
    );
    return {
      id: `${level}-${seed}`,
      seed,
      level,
      title: place.title,
      layout,
      victim,
      murderer,
      clues: made.clues,
      people: rng.shuffle([...characterIds]).slice(0, size),
      solution,
      rating: made.rating,
    };
  }
}

const isWalkable = (layout: Layout, cell: number): boolean => {
  const o = layout.objects[cell];
  return o === null || WALKABLE[o];
};

/**
 * One person per row and per column, on walkable cells. People are assigned to rows in a shuffled order,
 * so a person's index says nothing about where they stand.
 */
function randomSolution(rng: Rng, layout: Layout): number[] | null {
  const n = layout.size;
  const rowCell = new Array<number>(n).fill(-1);
  const colUsed = new Array<boolean>(n).fill(false);
  const fill = (r: number): boolean => {
    if (r === n) return true;
    for (const c of rng.shuffle([...Array(n).keys()])) {
      const cell = r * n + c;
      if (colUsed[c] || !isWalkable(layout, cell)) continue;
      colUsed[c] = true;
      rowCell[r] = cell;
      if (fill(r + 1)) return true;
      colUsed[c] = false;
    }
    return false;
  };
  if (!fill(0)) return null;
  return rng.shuffle([...Array(n).keys()]).map((r) => rowCell[r]);
}

/** A person whose room holds exactly one other person (who becomes the murderer), or -1. */
function pickVictim(rng: Rng, layout: Layout, solution: number[]): number {
  const count = new Map<number, number>();
  for (const cell of solution) count.set(layout.roomOf[cell], (count.get(layout.roomOf[cell]) ?? 0) + 1);
  const options = solution.map((_, p) => p).filter((p) => count.get(layout.roomOf[solution[p]]) === 2);
  return options.length > 0 ? rng.pick(options) : -1;
}

/** Number of walkable cells where `clue` would hold for `person`, everyone else staying put. Fewer = stronger. */
function strengthOf(clue: Clue, person: number, solution: number[], layout: Layout): number {
  const pos = [...solution];
  let k = 0;
  for (let cell = 0; cell < pos.length * pos.length; cell++) {
    if (!isWalkable(layout, cell)) continue;
    pos[person] = cell;
    if (holds(clue, person, pos, layout)) k++;
  }
  return k;
}

interface Scored {
  clue: Clue;
  strength: number;
}

/**
 * Chooses one true clue per person. Returns the clues and their rating, or null when this draft gives no
 * unique puzzle that the solver can finish within `maxTier`.
 */
function makeClues(
  rng: Rng,
  layout: Layout,
  victim: number,
  solution: number[],
  maxTier: number,
): { clues: Clue[]; rating: Rating } | null {
  const n = solution.length;
  const people = [...Array(n).keys()];
  const all: Scored[][] = people.map((p) => {
    const scored = trueClues(p, solution, layout).map((clue) => ({ clue, strength: strengthOf(clue, p, solution, layout) }));
    // An 'and' clue that fits as many cells as its room part says nothing more, and reads oddly
    // (« J'étais au hammam, mais pas sur un tapis. » in a hammam without rugs).
    // A clue that names the murderer would spoil the accusation.
    const useful = scored.filter(
      (s) =>
        !namesMurderer(s.clue, p, victim) &&
        (s.clue.kind !== 'and' || s.strength < strengthOf(s.clue.parts[0], p, solution, layout)),
    );
    // Shuffled, then stably sorted strongest first: ties are broken at random.
    return rng.shuffle(useful).sort((a, b) => a.strength - b.strength);
  });
  const chosen: Scored[] = all.map((list) => list[0]);
  // A fresh core every time: the solver caches its compiled form per core object.
  const core = (): PuzzleCore => ({ layout, victim, clues: chosen.map((s) => s.clue) });

  if (!repair(layout, solution, chosen, all, core)) return null;
  if (givesAwayMurderer(core().clues, victim)) return null;
  let r = rate(core());
  if (!r.solved || r.maxTier > maxTier) return null;

  // Weaken: for each person in a random order, the weakest true clue that keeps the puzzle unique, solvable
  // and within maxTier. A candidate that makes the puzzle too hard is skipped, not a reason to stop.
  for (const p of rng.shuffle(people)) {
    const current = chosen[p];
    const weaker = all[p].filter((s) => s.strength > current.strength).reverse();
    for (const s of weaker) {
      chosen[p] = s;
      const c = core();
      if (!givesAwayMurderer(c.clues, victim) && countSolutions(c) === 1) {
        const rs = rate(c);
        if (rs.solved && rs.maxTier <= maxTier) {
          r = rs;
          break;
        }
      }
      chosen[p] = current;
    }
  }
  return { clues: chosen.map((s) => s.clue), rating: { solved: r.solved, maxTier: r.maxTier, steps: r.steps } };
}

/**
 * Makes the draft unique: while a second placement fits every clue, give some person the strongest true clue
 * that this placement breaks. Repairs rarely succeed after the first replacement, so it gives up early
 * (the caller then draws a new draft).
 */
function repair(
  layout: Layout,
  solution: number[],
  chosen: Scored[],
  all: Scored[][],
  core: () => PuzzleCore,
): boolean {
  const n = solution.length;
  for (let replaced = 0; ; replaced++) {
    const found = findSolutions(core(), 2);
    if (found.length === 1) return true;
    const other = found.find((s) => s.some((cell, i) => cell !== solution[i]));
    if (!other || replaced === MAX_REPAIRS) return false;
    let best: [number, Scored] | null = null;
    for (let p = 0; p < n; p++) {
      for (const s of all[p]) {
        if (best && s.strength >= best[1].strength) break;
        if (!holds(s.clue, p, other, layout)) best = [p, s];
      }
    }
    if (!best) return false;
    chosen[best[0]] = best[1];
  }
}
