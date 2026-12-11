<script lang="ts">
  // The play screen. All game rules live in game/state.ts; this component turns gestures into actions.
  import { untrack } from 'svelte';
  import { CHARACTERS, faceUrl } from '../data/characters';
  import { clueText } from '../engine/clues';
  import type { Puzzle } from '../engine/types';
  import { allPlaced, apply, newGame, type Action, type GameState, type Mode } from '../game/state';
  import Board from './Board.svelte';
  import ClueDrawer from './ClueDrawer.svelte';
  import { LEVEL_NAMES } from './labels';
  import { roomTint } from './palette';
  import Sprites from './Sprites.svelte';
  import Tray from './Tray.svelte';

  interface Props {
    puzzle: Puzzle;
    /** A saved game to resume, or null for a new one. */
    initial?: GameState | null;
    onchange?: (s: GameState) => void;
    onwin?: (s: GameState) => void;
  }
  let { puzzle, initial = null, onchange, onwin }: Props = $props();

  // The parent re-creates this component for another puzzle, so the first values are the ones to keep.
  let game = $state.raw(untrack(() => initial ?? newGame(puzzle)));
  let showWrong = $state(false);
  let errorShown = $state(false);
  let errorTimer: ReturnType<typeof setTimeout> | undefined;

  const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
  // A saved game may name a character a later version no longer has: show the id, without a face.
  const cast = $derived(
    puzzle.people.map((id) => {
      const c = byId.get(id);
      return { name: c?.name ?? id, gender: c?.gender ?? ('m' as const), face: c ? faceUrl(id) : '' };
    }),
  );
  const names = $derived(cast.map((c) => c.name));
  const faces = $derived(cast.map((c) => c.face));
  const texts = $derived(
    puzzle.clues.map((clue, p) =>
      clueText(clue, p, { layout: puzzle.layout, names, genders: cast.map((c) => c.gender), victim: puzzle.victim }),
    ),
  );
  const size = $derived(puzzle.layout.size);
  const playing = $derived(game.outcome === 'playing');

  function act(a: Action) {
    // The red rings of Vérifier stay until the next action (reading a testimony is not one).
    if (a.type !== 'tick' && a.type !== 'select') showWrong = a.type === 'verify';
    const next = apply(game, a);
    if (next === game) return;
    game = next;
    onchange?.(game);
    if (a.type === 'accuse') {
      if (game.outcome === 'won') onwin?.(game);
      else flashError();
    }
  }

  function flashError() {
    errorShown = true;
    clearTimeout(errorTimer);
    errorTimer = setTimeout(() => (errorShown = false), 3000);
  }

  function tapCell(cell: number) {
    const occupant = game.placements.indexOf(cell);
    // Tapping someone on the board takes them back, unless another person is ready to take their cell.
    if (game.mode === 'place' && occupant >= 0 && (game.selected === null || game.selected === occupant)) {
      act({ type: 'tapPlaced', person: occupant });
    } else {
      act({ type: 'tapCell', cell });
    }
  }

  function pick(person: number) {
    act(game.mode === 'accuse' ? { type: 'accuse', person } : { type: 'select', person });
  }

  const toggle = (mode: Mode) => act({ type: 'setMode', mode: game.mode === mode ? 'place' : mode });

  // The clock: one tick a second, nothing counted while the page is hidden.
  $effect(() => {
    if (!playing) return;
    let last = Date.now();
    const elapsed = () => {
      const now = Date.now();
      const ms = Math.min(now - last, 5000); // a throttled timer never adds a long gap
      last = now;
      if (ms > 0 && !document.hidden) act({ type: 'tick', ms });
    };
    const onVisibility = () => {
      if (document.hidden) elapsed();
      else last = Date.now();
    };
    const id = setInterval(elapsed, 1000);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(errorTimer);
    };
  });

  function clock(ms: number): string {
    const s = Math.floor(ms / 1000);
    const two = (x: number) => String(x).padStart(2, '0');
    const h = Math.floor(s / 3600);
    return (h ? `${h}:` : '') + `${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  }
</script>

<Sprites />
<div class="game">
  <div class="top">
    <a class="back" href="#/" aria-label="Retour">‹</a>
    <span class="lvl">{LEVEL_NAMES[puzzle.level].toUpperCase()} · {size}×{size}</span>
    <span class="clock">{clock(game.elapsedMs)}</span>
  </div>
  <h1 class="ttl">{puzzle.title}</h1>
  <p class="sub">Qui a tué {names[puzzle.victim]}&nbsp;?</p>

  <div class="stage">
    <Board {puzzle} {game} {faces} {names} {showWrong} onTap={tapCell} onLong={(cell) => act({ type: 'longPressCell', cell })} />
    {#if errorShown}
      <div class="toast" role="alert">Ton enquête comporte des erreurs</div>
    {/if}
  </div>

  <div class="legend">
    {#each puzzle.layout.rooms as room, i (i)}
      <span><i style="background:{roomTint(i)}"></i>{room.name}</span>
    {/each}
  </div>

  <Tray
    {names}
    {faces}
    placements={game.placements}
    selected={game.selected}
    victim={puzzle.victim}
    accusing={game.mode === 'accuse'}
    onPick={pick}
  />
  <ClueDrawer {names} {faces} {texts} victim={puzzle.victim} selected={game.selected} onPick={(person) => act({ type: 'select', person })} />

  <div class="btns">
    <button class="b2" aria-label="Annuler" disabled={game.history.length === 0} onclick={() => act({ type: 'undo' })}>↶</button>
    <button class="b2" aria-label="Barrer" aria-pressed={game.mode === 'cross'} onclick={() => toggle('cross')}>×</button>
    <button class="b2" aria-label="Crayon" aria-pressed={game.mode === 'pencil'} onclick={() => toggle('pencil')}>✎</button>
    <button class="b2" aria-label="Vérifier" onclick={() => act({ type: 'verify' })}>✓</button>
    <button class="b1" aria-pressed={game.mode === 'accuse'} disabled={!allPlaced(game)} onclick={() => toggle('accuse')}>Accuser</button>
  </div>
</div>

<style>
  .game {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 4px 6px 10px;
    background-image: radial-gradient(circle at 15% 5%, #fbf3df 0, transparent 55%),
      radial-gradient(circle at 90% 95%, #ead7ae 0, transparent 50%);
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    color: var(--muted);
    padding: 0 10px;
  }
  .back {
    font-size: 24px;
    line-height: 1;
    color: var(--muted);
    text-decoration: none;
    padding: 0 8px 0 0;
  }
  .lvl {
    letter-spacing: 1.5px;
    font-size: 11px;
    color: var(--lapis);
    font-weight: 700;
  }
  .clock {
    font-variant-numeric: tabular-nums;
  }
  .ttl {
    text-align: center;
    font-size: 21px;
    font-weight: 700;
    color: var(--title);
    margin: 2px 0 0;
  }
  .sub {
    text-align: center;
    font-size: 13px;
    font-style: italic;
    color: var(--muted);
    margin: 0 0 8px;
  }
  .stage {
    position: relative;
    display: flex;
    justify-content: center;
  }
  .toast {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 5;
    padding: 12px 18px;
    border-radius: 12px;
    background: rgba(59, 42, 23, 0.92);
    color: #f7e7b4;
    font-weight: 700;
    text-align: center;
    box-shadow: inset 0 0 0 1.5px var(--victim), 0 6px 18px rgba(0, 0, 0, 0.3);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 3px 10px;
    font-size: 11px;
    margin: 7px 6px 0;
    color: var(--text);
  }
  .legend i {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 3px;
    margin-right: 4px;
    vertical-align: -1px;
    border: 1px solid #5b3b1a66;
  }
  .btns {
    display: flex;
    gap: 8px;
    margin: auto 4px 0;
    padding-top: 10px;
  }
  .b2 {
    width: 46px;
    height: 44px;
    border: 1.5px solid var(--frame);
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font: inherit;
    font-size: 19px;
    color: var(--text);
    background: none;
    padding: 0;
  }
  .b2[aria-pressed='true'] {
    background: var(--lapis);
    border-color: var(--lapis);
    color: #f7e7b4;
  }
  .b2:disabled {
    opacity: 0.4;
  }
  .b1 {
    flex: 1;
    height: 44px;
    border: 0;
    border-radius: 12px;
    background: var(--lapis);
    color: #f7e7b4;
    display: flex;
    align-items: center;
    justify-content: center;
    font: inherit;
    font-weight: 700;
    font-size: 16px;
    letter-spacing: 0.6px;
    box-shadow: inset 0 0 0 1.5px var(--gold);
  }
  .b1:disabled {
    opacity: 0.45;
  }
  .b1[aria-pressed='true'] {
    background: var(--victim);
  }
  button {
    cursor: pointer;
    touch-action: manipulation;
  }
</style>
