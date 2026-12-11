<script lang="ts">
  // The floor plan: rooms, walls, objects, and the player's marks. Tap and long press are reported per cell.
  import type { Puzzle } from '../engine/types';
  import type { GameState } from '../game/state';
  import { roomTint } from './palette';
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

  /** Room tint and walls: thick between rooms, a faint line inside a room, none on the outer edge (the frame). */
  function cellStyle(i: number): string {
    const r = Math.floor(i / n), c = i % n, room = layout.roomOf[i];
    const sides = [[-1, 0, 'top'], [1, 0, 'bottom'], [0, -1, 'left'], [0, 1, 'right']] as const;
    const borders = sides.map(([dr, dc, side]) => {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) return `border-${side}:0`;
      return layout.roomOf[rr * n + cc] !== room
        ? `border-${side}:1.5px solid var(--wall)`
        : `border-${side}:.5px solid rgba(91,59,26,.22)`;
    });
    return `background:${roomTint(room)};${borders.join(';')}`;
  }

  // Built once per puzzle: a handler that outlives re-renders, so a press is never split between two.
  const cells = $derived(
    Array.from({ length: n * n }, (_, i) => ({
      i,
      style: cellStyle(i),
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
    width: min(100vw - 12px, 381px);
    height: min(100vw - 12px, 381px);
    border: 3px double var(--frame);
    outline: 1.5px solid var(--wall);
    outline-offset: -4px;
    box-sizing: border-box;
    border-radius: 3px;
    background: var(--wall);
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
    z-index: 2;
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
    color: #7a4a20;
    opacity: 0.7;
    font-weight: 700;
    position: relative;
  }
  .notes {
    position: relative;
    z-index: 1;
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
