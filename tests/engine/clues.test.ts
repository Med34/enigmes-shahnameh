import { describe, expect, it } from 'vitest';
import { clueText, holds, trueClues, type TextCtx } from '../../src/engine/clues';
import type { Clue, Layout } from '../../src/engine/types';
import { L4, SOL4 } from '../fixtures';

describe('holds', () => {
  it('rooms, objects, neighbours', () => {
    expect(holds({ kind: 'inRoom', room: 0 }, 0, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'inRoom', room: 1 }, 0, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'notInRoom', room: 1 }, 0, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'onObject', object: 'cushion' }, 1, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'notOnObject', object: 'cushion' }, 1, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'besideObject', object: 'column' }, 2, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'besideObject', object: 'column' }, 1, SOL4, L4)).toBe(false); // diagonal does not count
  });

  it('beside does not reach through a wall', () => {
    // Cell 6 (row 1, col 2) is in room 1; the column on cell 10, just below, is in room 3.
    expect(holds({ kind: 'besideObject', object: 'column' }, 2, [0, 5, 6, 14], L4)).toBe(false);
  });

  it('relations and positions', () => {
    expect(holds({ kind: 'sameRoomAs', other: 3 }, 2, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'notSameRoomAs', other: 3 }, 2, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'direction', other: 1, dir: 'north' }, 0, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'direction', other: 1, dir: 'south' }, 0, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'direction', other: 2, dir: 'west' }, 1, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'direction', other: 2, dir: 'east' }, 3, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'alone' }, 2, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'alone' }, 3, [0, 5, 11, 12], L4)).toBe(true);
    expect(holds({ kind: 'corner' }, 0, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'corner' }, 2, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'edge' }, 1, SOL4, L4)).toBe(false);
    expect(holds({ kind: 'edge' }, 2, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'and', parts: [{ kind: 'inRoom', room: 3 }, { kind: 'notOnObject', object: 'rug' }] }, 2, SOL4, L4)).toBe(true);
    expect(holds({ kind: 'and', parts: [{ kind: 'inRoom', room: 3 }, { kind: 'onObject', object: 'rug' }] }, 2, SOL4, L4)).toBe(false);
  });
});

describe('trueClues', () => {
  it('offers no beside clue across a wall', () => {
    const cs = trueClues(2, [0, 5, 6, 14], L4);
    expect(cs.some((c) => c.kind === 'besideObject' || (c.kind === 'and' && c.parts[1].kind === 'besideObject'))).toBe(false);
  });

  it('returns only true clues, never about the speaker', () => {
    for (let p = 0; p < 4; p++) {
      for (const c of trueClues(p, SOL4, L4)) {
        expect(holds(c, p, SOL4, L4)).toBe(true);
        if ('other' in c) expect(c.other).not.toBe(p);
      }
    }
    expect(trueClues(2, SOL4, L4)).toContainEqual({ kind: 'inRoom', room: 3 });
  });

  it('offers relations to every other person and room combinations', () => {
    const cs = trueClues(2, SOL4, L4);
    for (const other of [0, 1, 3]) {
      expect(cs.some((c) => c.kind === 'direction' && c.other === other)).toBe(true);
      expect(cs.some((c) => (c.kind === 'sameRoomAs' || c.kind === 'notSameRoomAs') && c.other === other)).toBe(true);
    }
    expect(cs).toContainEqual({ kind: 'and', parts: [{ kind: 'inRoom', room: 3 }, { kind: 'besideObject', object: 'column' }] });
    expect(cs).toContainEqual({ kind: 'and', parts: [{ kind: 'inRoom', room: 3 }, { kind: 'notOnObject', object: 'rug' }] });
  });
});

describe('clueText', () => {
  const ctx: TextCtx = { layout: L4, names: ['Afrasiyab', 'Hajir', 'Tahmineh', 'Esfandiyar'], genders: ['m', 'm', 'f', 'm'], victim: 1 };

  it('speaks exact French', () => {
    expect(clueText({ kind: 'inRoom', room: 3 }, 2, ctx)).toBe("J'étais dans les écuries.");
    expect(clueText({ kind: 'inRoom', room: 0 }, 1, ctx)).toBe('Le corps a été retrouvé dans le hammam.');
    expect(clueText({ kind: 'alone' }, 2, ctx)).toBe("J'étais seule dans ma pièce.");
    expect(clueText({ kind: 'onObject', object: 'cushion' }, 2, ctx)).toBe("J'étais assise sur un coussin.");
    expect(clueText({ kind: 'direction', other: 0, dir: 'south' }, 2, ctx)).toBe("J'étais plus au sud qu'Afrasiyab.");
    expect(clueText({ kind: 'sameRoomAs', other: 3 }, 2, ctx)).toBe("J'étais dans la même pièce qu'Esfandiyar.");
    expect(clueText({ kind: 'besideObject', object: 'altar' }, 0, ctx)).toBe("J'étais juste à côté de l'autel du feu.");
    expect(clueText({ kind: 'and', parts: [{ kind: 'inRoom', room: 3 }, { kind: 'notOnObject', object: 'rug' }] }, 2, ctx))
      .toBe("J'étais dans les écuries, mais pas sur un tapis.");
  });

  it('handles negations, the masculine, and other relations', () => {
    expect(clueText({ kind: 'notInRoom', room: 1 }, 0, ctx)).toBe("Je n'étais pas dans le jardin.");
    expect(clueText({ kind: 'onObject', object: 'rug' }, 0, ctx)).toBe("J'étais assis sur un tapis.");
    expect(clueText({ kind: 'alone' }, 3, ctx)).toBe("J'étais seul dans ma pièce.");
    expect(clueText({ kind: 'notOnObject', object: 'cushion' }, 3, ctx)).toBe("Je n'étais pas sur un coussin.");
    expect(clueText({ kind: 'notSameRoomAs', other: 2 }, 0, ctx)).toBe("Je n'étais pas dans la même pièce que Tahmineh.");
    expect(clueText({ kind: 'direction', other: 3, dir: 'east' }, 0, ctx)).toBe("J'étais plus à l'est qu'Esfandiyar.");
    expect(clueText({ kind: 'direction', other: 2, dir: 'west' }, 0, ctx)).toBe("J'étais plus à l'ouest que Tahmineh.");
    expect(clueText({ kind: 'corner' }, 0, ctx)).toBe("J'étais dans un coin.");
    expect(clueText({ kind: 'edge' }, 2, ctx)).toBe("J'étais contre un mur extérieur.");
    expect(clueText({ kind: 'and', parts: [{ kind: 'inRoom', room: 3 }, { kind: 'besideObject', object: 'column' }] }, 2, ctx))
      .toBe("J'étais dans les écuries, juste à côté de la colonne.");
  });

  it('does not elide before an H', () => {
    expect(clueText({ kind: 'direction', other: 1, dir: 'north' }, 0, ctx)).toBe("J'étais plus au nord que Hajir.");
    expect(clueText({ kind: 'sameRoomAs', other: 1 }, 0, ctx)).toBe("J'étais dans la même pièce que Hajir.");
  });

  it('turns the victim clue into the passive', () => {
    expect(clueText({ kind: 'notOnObject', object: 'rug' }, 1, ctx)).toBe("Le corps n'a pas été retrouvé sur un tapis.");
    expect(clueText({ kind: 'onObject', object: 'cushion' }, 1, ctx)).toBe('Le corps a été retrouvé sur un coussin.');
    expect(clueText({ kind: 'direction', other: 0, dir: 'south' }, 1, ctx)).toBe("Le corps a été retrouvé plus au sud qu'Afrasiyab.");
    expect(clueText({ kind: 'and', parts: [{ kind: 'inRoom', room: 0 }, { kind: 'notOnObject', object: 'rug' }] }, 1, ctx))
      .toBe('Le corps a été retrouvé dans le hammam, mais pas sur un tapis.');
  });

  it('says "a" rather than "the" object when the grid has several of them', () => {
    const twoPools: Layout = { ...L4, objects: L4.objects.map((o, i) => (i === 15 ? 'pool' : o)) };
    const c: Clue = { kind: 'besideObject', object: 'pool' };
    expect(clueText(c, 0, ctx)).toBe("J'étais juste à côté du bassin.");
    expect(clueText(c, 0, { ...ctx, layout: twoPools })).toBe("J'étais juste à côté d'un bassin.");
    expect(clueText({ kind: 'besideObject', object: 'column' }, 0, ctx)).toBe("J'étais juste à côté de la colonne.");
    expect(clueText({ kind: 'besideObject', object: 'cypress' }, 0, ctx)).toBe("J'étais juste à côté du cyprès.");
  });
});
