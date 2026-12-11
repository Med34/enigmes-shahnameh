<script lang="ts">
  // The floor plan: rooms, walls, objects, and the player's marks. Tap and long press are reported per cell.
  import type { Puzzle } from '../engine/types';
  import type { GameState } from '../game/state';
  import { roomColour } from './palette';
  import { pressHandler } from './press';

  interface Props {
    puzzle: Puzzle;
    game: GameState;
    /** Face image of each person. */
    faces: string[];
    names: string[];
    /** Ring the people of game.wrong (after Vérifier). */
    showWrong: boolean;
    onTap: (cell: number) => void;
    onLong: (cell: number) => void;
  }
  let { puzzle, game, faces, names, showWrong, onTap, onLong }: Props = $props();

  const layout = $derived(puzzle.layout);
  const n = $derived(layout.size);

  const WALL = '#2a1c0e';
  const GOLD = '#e1b552';
  /** Band and gold widths of a room's carpet border (narrower on the 9×9 board). */
  const bands = $derived(n > 7 ? [4, 6] : [5, 7]);

  /** Walls between rooms, and the room's carpet border (band over gold) along walls and the frame. */
  function cellLook(i: number): { style: string; band: string } {
    const r = Math.floor(i / n), c = i % n, room = layout.roomOf[i];
    const sides = [[-1, 0, 'top', '0 #px'], [1, 0, 'bottom', '0 -#px'], [0, -1, 'left', '#px 0'], [0, 1, 'right', '-#px 0']] as const;
    const borders: string[] = [];
    const lines: string[] = [];
    const band: string[] = [];
    const gold: string[] = [];
    for (const [dr, dc, side, offset] of sides) {
      const rr = r + dr, cc = c + dc;
      const edge = rr < 0 || cc < 0 || rr >= n || cc >= n;
      const wall = !edge && layout.roomOf[rr * n + cc] !== room;
      if (wall) borders.push(`border-${side}:1px solid ${WALL}`);
      // A faint line between two cells of a room, drawn once (by the cell on the left or above).
      else if (!edge && (side === 'right' || side === 'bottom')) lines.push(`border-${side}:1px solid rgba(42,28,14,.22)`);
      if (wall || edge) {
        band.push(`inset ${offset.replace('#', String(bands[0]))} 0 ${roomColour(room).band}`);
        gold.push(`inset ${offset.replace('#', String(bands[1]))} 0 ${GOLD}`);
      }
    }
    const shadow = band.length ? [`box-shadow:${[...band, ...gold].join(',')}`] : [];
    return { style: borders.join(';'), band: [...lines, ...shadow].join(';') };
  }

  // Built once per puzzle: a handler that outlives re-renders, so a press is never split between two.
  const cells = $derived(
    Array.from({ length: n * n }, (_, i) => ({
      i,
      ...cellLook(i),
      x: (i % n) * 100,
      y: Math.floor(i / n) * 100,
      room: layout.roomOf[i],
      object: layout.objects[i],
      press: pressHandler(() => onTap(i), () => onLong(i)),
    })),
  );

  const occupantOf = $derived.by(() => {
    const at = new Array<number>(n * n).fill(-1);
    game.placements.forEach((cell, p) => {
      if (cell !== null) at[cell] = p;
    });
    return at;
  });

  function label(i: number): string {
    const where = `Ligne ${Math.floor(i / n) + 1}, colonne ${(i % n) + 1}`;
    const p = occupantOf[i];
    if (p >= 0) return `${where} : ${names[p]}`;
    return game.crosses[i] ? `${where} : barrée` : where;
  }
</script>

<div class="board" style="--n:{n}" role="grid" tabindex="-1" oncontextmenu={(e) => e.preventDefault()}>
  {#each cells as cell (cell.i)}
    {@const p = occupantOf[cell.i]}
    <div class="cell" data-testid="cell-{cell.i}" style={cell.style} role="gridcell" aria-label={label(cell.i)} {...cell.press}>
      <!-- One drawing for the whole board: each cell shows its own 100×100 window of it, so floors run on across cells. -->
      <svg class="floor" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <g transform="translate({-cell.x} {-cell.y})"><rect x={cell.x} y={cell.y} width="100" height="100" fill="url(#floor-{cell.room})" /></g>
      </svg>
      <span class="band" style={cell.band}></span>
      {#if cell.object}
        <svg class={cell.object === 'rug' ? 'full' : 'obj'} viewBox="0 0 100 100" aria-hidden="true"><use href="#s-{cell.object}" /></svg>
      {/if}
      {#if p >= 0}
        <span
          class="tok"
          class:victim={p === puzzle.victim}
          class:wrong={showWrong && game.wrong.includes(p)}
          style="background-image:url({faces[p]})"
        ></span>
      {:else if game.crosses[cell.i]}
        <span class="x">×</span>
      {:else if game.pencil[cell.i].length}
        <span class="notes">
          {#each game.pencil[cell.i] as q (q)}<span class="mini" style="background-image:url({faces[q]})"></span>{/each}
        </span>
      {/if}
    </div>
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    grid-template-rows: repeat(var(--n), minmax(0, 1fr));
    /* The carpet frame: dark border, then gold and red rings drawn outside it. */
    width: min(100vw - 22px, 371px);
    height: min(100vw - 22px, 371px);
    border: 3px solid #2a1c0e;
    box-sizing: border-box;
    border-radius: 2px;
    background: #2a1c0e;
    box-shadow: 0 0 0 2px #e1b552, 0 0 0 5px #8e2f1d, 0 6px 14px rgba(59, 42, 23, 0.35);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .cell {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    overflow: hidden;
  }
  .floor {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    pointer-events: none;
  }
  .band {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    z-index: 1;
    pointer-events: none;
  }
  .cell svg.full,
  .cell svg.obj {
    z-index: 2;
  }
  .cell svg.full {
    position: absolute;
    inset: 1px;
    width: calc(100% - 2px);
    height: calc(100% - 2px);
  }
  .cell svg.obj {
    position: absolute;
    inset: 2px;
    width: calc(100% - 4px);
    height: calc(100% - 4px);
  }
  .tok {
    display: inline-block;
    width: 72%;
    aspect-ratio: 1;
    border-radius: 50%;
    background-size: cover;
    background-position: center;
    flex: none;
    position: relative;
    z-index: 3;
    box-shadow: 0 0 0 2px var(--gold), 0 1px 3px rgba(0, 0, 0, 0.4);
  }
  .tok.victim {
    box-shadow: 0 0 0 2px var(--victim), 0 1px 3px rgba(0, 0, 0, 0.4);
  }
  .tok.wrong {
    box-shadow: 0 0 0 2px #fff, 0 0 0 4.5px #b3261e, 0 1px 3px rgba(0, 0, 0, 0.4);
  }
  .x {
    font-size: 24px;
    line-height: 1;
    color: #2a1c0e;
    text-shadow: 0 0 3px #fff8e6, 0 0 6px #fff8e6;
    font-weight: 700;
    position: relative;
    z-index: 3;
  }
  .notes {
    position: relative;
    z-index: 3;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1px;
    width: 90%;
    justify-items: center;
  }
  .mini {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 50%;
    background-size: cover;
    background-position: center;
    box-shadow: 0 0 0 1px var(--gold);
  }
</style>
