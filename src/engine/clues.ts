// Clues: whether a clue holds, every true clue for a person, and its French testimony.
import { colOf, neighbours4, rowOf } from './grid';
import type { Clue, Dir, Layout, ObjectKind, WalkableObject } from './types';

/** Does `clue`, given by `person`, hold when person i stands on cell pos[i]? */
export function holds(clue: Clue, person: number, pos: number[], layout: Layout): boolean {
  const n = layout.size;
  const cell = pos[person];
  switch (clue.kind) {
    case 'inRoom':
      return layout.roomOf[cell] === clue.room;
    case 'notInRoom':
      return layout.roomOf[cell] !== clue.room;
    case 'onObject':
      return layout.objects[cell] === clue.object;
    case 'notOnObject':
      return layout.objects[cell] !== clue.object;
    case 'besideObject':
      return besideObjects(cell, layout).has(clue.object);
    case 'sameRoomAs':
      return layout.roomOf[cell] === layout.roomOf[pos[clue.other]];
    case 'notSameRoomAs':
      return layout.roomOf[cell] !== layout.roomOf[pos[clue.other]];
    case 'direction':
      return isDir(cell, pos[clue.other], clue.dir, n);
    case 'alone':
      return pos.every((c, j) => j === person || layout.roomOf[c] !== layout.roomOf[cell]);
    case 'corner':
      return isBorderRow(cell, n) && isBorderCol(cell, n);
    case 'edge':
      return isBorderRow(cell, n) || isBorderCol(cell, n);
    case 'and':
      return holds(clue.parts[0], person, pos, layout) && holds(clue.parts[1], person, pos, layout);
  }
}

/** North = strictly smaller row; west = strictly smaller column. */
export function isDir(cell: number, other: number, dir: Dir, size: number): boolean {
  switch (dir) {
    case 'north':
      return rowOf(cell, size) < rowOf(other, size);
    case 'south':
      return rowOf(cell, size) > rowOf(other, size);
    case 'west':
      return colOf(cell, size) < colOf(other, size);
    case 'east':
      return colOf(cell, size) > colOf(other, size);
  }
}

/** Objects on a cell that shares a side with `cell` inside the same room: a wall in between breaks "beside". */
function besideObjects(cell: number, layout: Layout): Set<ObjectKind> {
  const out = new Set<ObjectKind>();
  for (const j of neighbours4(cell, layout.size)) {
    const o = layout.objects[j];
    if (o !== null && layout.roomOf[j] === layout.roomOf[cell]) out.add(o);
  }
  return out;
}

/**
 * Whether `clue`, given by `person`, puts someone in the same room as the victim. Only the murderer shares the
 * victim's room, so such a clue would name the murderer outright: puzzles never use one.
 */
export function namesMurderer(clue: Clue, person: number, victim: number): boolean {
  return clue.kind === 'sameRoomAs' && (person === victim || clue.other === victim);
}

/** The room a clue places its speaker in (« J'étais dans le hammam », alone or before « mais… »), or null. */
function roomNamed(clue: Clue): number | null {
  if (clue.kind === 'inRoom') return clue.room;
  if (clue.kind === 'and') return roomNamed(clue.parts[0]);
  return null;
}

/**
 * Whether the testimonies give the murderer away before the grid is solved: a clue puts someone in the same
 * room as the victim, or a suspect names the room the victim's clue names (only the murderer shares it).
 */
export function givesAwayMurderer(clues: Clue[], victim: number): boolean {
  if (clues.some((c, person) => namesMurderer(c, person, victim))) return true;
  const room = roomNamed(clues[victim]);
  return room !== null && clues.some((c, person) => person !== victim && roomNamed(c) === room);
}

const isBorderRow = (cell: number, n: number) => rowOf(cell, n) === 0 || rowOf(cell, n) === n - 1;
const isBorderCol = (cell: number, n: number) => colOf(cell, n) === 0 || colOf(cell, n) === n - 1;

const WALKABLE_OBJECTS: WalkableObject[] = ['rug', 'cushion'];

/**
 * Every true atomic clue about `person` in `solution`, plus 'and' clues of the form
 * room + not-on-object and room + beside-object. Relations get one variant per other person.
 * 'alone' is never true for the victim of a valid solution (the murderer shares its room).
 */
export function trueClues(person: number, solution: number[], layout: Layout): Clue[] {
  const n = layout.size;
  const cell = solution[person];
  const room = layout.roomOf[cell];
  const present = new Set(layout.objects.filter((o): o is ObjectKind => o !== null));
  const out: Clue[] = [];

  out.push({ kind: 'inRoom', room });
  for (let k = 0; k < layout.rooms.length; k++) if (k !== room) out.push({ kind: 'notInRoom', room: k });

  const here = layout.objects[cell];
  const notOn: Clue[] = [];
  for (const o of WALKABLE_OBJECTS) {
    if (here === o) out.push({ kind: 'onObject', object: o });
    else if (present.has(o)) notOn.push({ kind: 'notOnObject', object: o });
  }
  out.push(...notOn);

  const besideClues: Clue[] = [...besideObjects(cell, layout)].sort().map((object) => ({ kind: 'besideObject', object }));
  out.push(...besideClues);

  for (let q = 0; q < solution.length; q++) {
    if (q === person) continue;
    const same = layout.roomOf[solution[q]] === room;
    out.push({ kind: same ? 'sameRoomAs' : 'notSameRoomAs', other: q });
    for (const dir of ['north', 'south', 'west', 'east'] as const) {
      if (isDir(cell, solution[q], dir, n)) out.push({ kind: 'direction', other: q, dir });
    }
  }

  if (holds({ kind: 'alone' }, person, solution, layout)) out.push({ kind: 'alone' });
  if (holds({ kind: 'corner' }, person, solution, layout)) out.push({ kind: 'corner' });
  if (holds({ kind: 'edge' }, person, solution, layout)) out.push({ kind: 'edge' });

  const inRoom: Clue = { kind: 'inRoom', room };
  for (const c of [...notOn, ...besideClues]) out.push({ kind: 'and', parts: [inRoom, c] });
  return out;
}

// ---------------------------------------------------------------------------------------------
// French testimony

export interface TextCtx {
  layout: Layout;
  names: string[];
  genders: ('m' | 'f')[];
  victim: number;
}

interface Noun {
  word: string;
  feminine: boolean;
}

const NOUNS: Record<ObjectKind, Noun> = {
  rug: { word: 'tapis', feminine: false },
  cushion: { word: 'coussin', feminine: false },
  pool: { word: 'bassin', feminine: false },
  column: { word: 'colonne', feminine: true },
  cypress: { word: 'cyprès', feminine: false },
  altar: { word: 'autel du feu', feminine: false },
};

/** Elision before a vowel. Persian names starting with H (Hajir, Houman…) take an aspirated h: no elision. */
const startsWithVowel = (w: string) => /^[aeiouàâäéèêëîïôöûü]/i.test(w);
const que = (w: string) => (startsWithVowel(w) ? `qu'${w}` : `que ${w}`);

/** "de l'autel du feu" / "du bassin" / "de la colonne" when there is at most one; "d'un bassin" otherwise. */
function besideObject(kind: ObjectKind, layout: Layout): string {
  const { word, feminine } = NOUNS[kind];
  const several = layout.objects.filter((o) => o === kind).length >= 2;
  if (several) return `d'${feminine ? 'une' : 'un'} ${word}`;
  if (startsWithVowel(word)) return `de l'${word}`;
  return feminine ? `de la ${word}` : `du ${word}`;
}

/** Comparatives: « plus au sud que Rostam » is any row below his, not only the cell just below. */
const DIRS: Record<Dir, string> = { north: 'plus au nord', south: 'plus au sud', east: "plus à l'est", west: "plus à l'ouest" };

interface Predicate {
  negative: boolean;
  /** What follows "J'étais" / "Le corps a été retrouvé". */
  phrase: string;
}

function predicate(clue: Exclude<Clue, { kind: 'and' }>, speaker: number, ctx: TextCtx): Predicate {
  const passive = speaker === ctx.victim;
  const e = ctx.genders[speaker] === 'f' ? 'e' : '';
  const name = (q: number) => ctx.names[q];
  switch (clue.kind) {
    case 'inRoom':
    case 'notInRoom':
      return { negative: clue.kind === 'notInRoom', phrase: ctx.layout.rooms[clue.room].inPhrase };
    case 'onObject':
      return { negative: false, phrase: `${passive ? '' : `assis${e} `}sur un ${NOUNS[clue.object].word}` };
    case 'notOnObject':
      return { negative: true, phrase: `sur un ${NOUNS[clue.object].word}` };
    case 'besideObject':
      return { negative: false, phrase: `juste à côté ${besideObject(clue.object, ctx.layout)}` };
    case 'sameRoomAs':
    case 'notSameRoomAs':
      return { negative: clue.kind === 'notSameRoomAs', phrase: `dans la même pièce ${que(name(clue.other))}` };
    case 'direction': {
      const target = name(clue.other);
      return { negative: false, phrase: `${DIRS[clue.dir]} ${que(target)}` };
    }
    case 'alone':
      return { negative: false, phrase: passive ? 'seul dans sa pièce' : `seul${e} dans ma pièce` };
    case 'corner':
      return { negative: false, phrase: 'dans un coin' };
    case 'edge':
      return { negative: false, phrase: 'contre un mur extérieur' };
  }
}

function clause(p: Predicate, passive: boolean): string {
  if (passive) return p.negative ? `Le corps n'a pas été retrouvé ${p.phrase}` : `Le corps a été retrouvé ${p.phrase}`;
  return p.negative ? `Je n'étais pas ${p.phrase}` : `J'étais ${p.phrase}`;
}

/** The testimony of `speaker`, in the first person; the victim's clue is turned into the passive. */
export function clueText(clue: Clue, speaker: number, ctx: TextCtx): string {
  const passive = speaker === ctx.victim;
  if (clue.kind !== 'and') return `${clause(predicate(clue, speaker, ctx), passive)}.`;
  const [a, b] = clue.parts.map((c) => {
    if (c.kind === 'and') throw new Error('nested and-clues are not supported');
    return predicate(c, speaker, ctx);
  });
  const tail = b.negative ? `mais pas ${b.phrase}` : b.phrase;
  return `${clause(a, passive)}, ${tail}.`;
}
