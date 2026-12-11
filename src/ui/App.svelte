<script lang="ts">
  // Screens and what ties them to storage: saved games, stats, the supply of ready puzzles.
  import { untrack } from 'svelte';
  import { LEVELS } from '../engine/levels';
  import type { Level } from '../engine/types';
  import { newGame, type GameState } from '../game/state';
  import { emptyStats, recordFailedAccusation, recordWin, type LevelStats } from '../game/stats';
  import { KEYS, type Store } from '../game/storage';
  import type { PuzzleSupply } from '../game/supply';
  import About from './About.svelte';
  import Bench from './Bench.svelte';
  import Game from './Game.svelte';
  import Home from './Home.svelte';
  import { hrefOf, parseRoute, type Route } from './router';
  import Stats from './Stats.svelte';
  import Victory from './Victory.svelte';

  interface Props {
    store: Store;
    supply: Pick<PuzzleSupply, 'take' | 'warmUp'>;
  }
  let { store, supply }: Props = $props();

  type AllStats = Partial<Record<Level, LevelStats>>;
  const levels = Object.keys(LEVELS) as Level[];

  let route = $state<Route>({ name: 'home' });
  /** The game the play screen starts from (the component keeps its own state afterwards). */
  let game = $state.raw<GameState | null>(null);
  let session = $state(0);
  let waiting = $state(false);
  let failed = $state(false);
  let victory = $state.raw<{ game: GameState; stats: LevelStats } | null>(null);
  let allStats = $state.raw<AllStats>({});
  let saved = $state.raw<Record<Level, boolean>>(untrack(savedLevels));
  let loads = 0;

  const readStats = (): AllStats => store.get<AllStats>(KEYS.stats) ?? {};

  /** A saved game this version can show: still playing, one placement per person. */
  function resumable(s: GameState | null): s is GameState {
    return !!s && s.outcome === 'playing' && Array.isArray(s.placements) && s.placements.length === s.puzzle?.people?.length;
  }

  function savedLevels(): Record<Level, boolean> {
    return Object.fromEntries(levels.map((l) => [l, resumable(store.get<GameState>(KEYS.current(l)))])) as Record<Level, boolean>;
  }

  function updateStats(level: Level, change: (s: LevelStats) => LevelStats): LevelStats {
    const all = readStats();
    const next = change(all[level] ?? emptyStats());
    allStats = { ...all, [level]: next };
    store.set(KEYS.stats, allStats);
    return next;
  }

  async function show(r: Route) {
    flush();
    route = r;
    victory = null;
    failed = false;
    if (r.name === 'home') saved = savedLevels();
    if (r.name === 'stats') allStats = readStats();
    const load = ++loads;
    if (r.name !== 'play') {
      game = null;
      waiting = false;
      return;
    }
    const kept = store.get<GameState>(KEYS.current(r.level));
    if (resumable(kept)) {
      game = kept;
      session++;
      waiting = false;
      return;
    }
    game = null;
    waiting = true;
    try {
      const fresh = newGame(await supply.take(r.level));
      store.set(KEYS.current(r.level), fresh); // kept even if the player left meanwhile: « Reprendre » finds it
      if (load !== loads) return;
      game = fresh;
      session++;
    } catch {
      if (load === loads) failed = true;
    } finally {
      if (load === loads) waiting = false;
    }
  }

  function startNew(level: Level) {
    store.remove(KEYS.current(level));
    const href = hrefOf({ name: 'play', level });
    if (location.hash === href) show({ name: 'play', level });
    else location.hash = href;
  }

  // Saving: at once when the board, a mark or a setting changes; clock ticks alone at most every 5 s.
  const SAVE_EVERY_MS = 5000;
  let written: GameState | null = null;
  let writtenAt = 0;
  let pending: GameState | null = null;
  const KEPT = ['placements', 'crosses', 'pencil', 'selected', 'mode', 'checks', 'wrong', 'failedAccusation', 'outcome', 'history'] as const;

  function write(s: GameState) {
    store.set(KEYS.current(s.puzzle.level), s);
    written = s;
    writtenAt = Date.now();
    pending = null;
  }

  function save(s: GameState) {
    const clockOnly = written !== null && KEPT.every((k) => written![k] === s[k]);
    if (clockOnly && Date.now() - writtenAt < SAVE_EVERY_MS) pending = s;
    else write(s);
  }

  function flush() {
    if (pending) write(pending);
  }

  function win(s: GameState) {
    const level = s.puzzle.level;
    const stats = updateStats(level, (st) => recordWin(st, s.elapsedMs, !s.failedAccusation));
    store.remove(KEYS.current(level));
    written = pending = null;
    victory = { game: s, stats };
  }

  const fail = (s: GameState) => updateStats(s.puzzle.level, recordFailedAccusation);

  // Once, at start: the store and the supply are set for the app's lifetime.
  untrack(() => {
    supply.warmUp();
    show(parseRoute(location.hash));
  });

  $effect(() => {
    const onHash = () => show(parseRoute(location.hash));
    const onHide = () => {
      if (document.hidden) flush();
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHide);
    };
  });
</script>

{#if route.name === 'bench'}
  <Bench />
{:else if route.name === 'stats'}
  <Stats stats={allStats} />
{:else if route.name === 'about'}
  <About />
{:else if route.name === 'play'}
  {@const level = route.level}
  {#if victory}
    <Victory game={victory.game} stats={victory.stats} onNext={() => show({ name: 'play', level })} />
  {:else if game}
    {#key session}
      <Game puzzle={game.puzzle} initial={game} onchange={save} onwin={win} onfail={fail} />
    {/key}
  {:else if failed}
    <div class="screen wait">
      <p>Le scribe n'a pas pu préparer l'énigme.</p>
      <button class="btn" onclick={() => show({ name: 'play', level })}>Réessayer</button>
      <a href="#/">Accueil</a>
    </div>
  {:else if waiting}
    <div class="screen wait">
      <p>Le scribe prépare l'énigme…</p>
    </div>
  {/if}
{:else}
  <Home {saved} onNew={startNew} />
{/if}

<style>
  .wait {
    justify-content: center;
    align-items: center;
    text-align: center;
    font-style: italic;
    color: var(--muted);
    font-size: 17px;
  }
</style>
