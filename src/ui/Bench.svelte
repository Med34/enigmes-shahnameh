<script lang="ts">
  // Hidden page (#/bench): times puzzle building in the worker on the device it runs on.
  import { onMount } from 'svelte';
  import { LEVELS } from '../engine/levels';
  import type { Level } from '../engine/types';
  import { generateInWorker } from '../worker/client';
  import { LEVEL_NAMES } from './labels';

  // Fixed seeds, so the times can be compared with the same puzzles built elsewhere.
  const SEEDS = [1, 2, 3];
  const levels = Object.keys(LEVELS) as Level[];

  type Row = { level: Level; times: number[]; error: string | null };
  let startupMs = $state<number | null>(null);
  let rows = $state<Row[]>([]);
  let running = $state(false);
  let copied = $state(false);

  const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);

  async function timed(level: Level, seed: number): Promise<number> {
    const t0 = performance.now();
    await generateInWorker(level, seed);
    return Math.round(performance.now() - t0);
  }

  async function run() {
    running = true;
    copied = false;
    startupMs = null;
    rows = levels.map((level) => ({ level, times: [], error: null }));
    try {
      startupMs = await timed('medium', 0); // first build also loads the worker: timed apart
    } catch (e) {
      rows[0].error = String(e);
    }
    for (const row of rows) {
      for (const seed of SEEDS) {
        if (row.error) break;
        try {
          row.times.push(await timed(row.level, seed));
        } catch (e) {
          row.error = String(e);
        }
      }
    }
    running = false;
  }

  function summary(): string {
    const lines = rows.map((r) => {
      const { size } = LEVELS[r.level];
      const times = r.times.map((t) => `${t} ms`).join(' · ');
      return `${LEVEL_NAMES[r.level]} ${size}×${size} : ${r.error ?? `${times} — moyenne ${mean(r.times)} ms`}`;
    });
    return [`Démarrage du worker : ${startupMs ?? '?'} ms`, ...lines, navigator.userAgent].join('\n');
  }

  async function copy() {
    await navigator.clipboard.writeText(summary());
    copied = true;
  }

  onMount(run);
</script>

<main>
  <h1>Mesure du générateur</h1>
  <p class="note">3 énigmes par niveau, fabriquées dans le worker, une à la fois.</p>

  <dl>
    <dt>Démarrage du worker</dt>
    <dd>{startupMs === null ? '…' : `${startupMs} ms`}</dd>
    {#each rows as row (row.level)}
      <dt>{LEVEL_NAMES[row.level]} {LEVELS[row.level].size}×{LEVELS[row.level].size}</dt>
      <dd>
        {#if row.error}
          <span class="error">Erreur : {row.error}</span>
        {:else}
          {#each row.times as t, i (i)}<span class="time">{t} ms</span>{/each}
          {#if row.times.length === SEEDS.length}
            <strong>moyenne {mean(row.times)} ms</strong>
          {:else}
            <span class="wait">…</span>
          {/if}
        {/if}
      </dd>
    {/each}
  </dl>

  <p class="ua">{typeof navigator === 'undefined' ? '' : navigator.userAgent}</p>

  <div class="actions">
    <button onclick={run} disabled={running}>{running ? 'Mesure en cours…' : 'Relancer'}</button>
    <button onclick={copy} disabled={running}>{copied ? 'Copié ✓' : 'Copier les résultats'}</button>
  </div>
  <a href="#/">Retour</a>
</main>

<style>
  main {
    min-height: 100dvh;
    padding: 24px 20px calc(24px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  h1 {
    margin: 0;
    color: var(--title);
    font-size: 26px;
    border-bottom: 2px solid var(--frame);
    padding-bottom: 6px;
  }
  .note,
  .ua {
    margin: 0;
    color: var(--muted);
    font-style: italic;
  }
  .ua {
    font-size: 12px;
    word-break: break-word;
  }
  dl {
    margin: 0;
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 8px 14px;
  }
  dt {
    font-weight: bold;
  }
  dd {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
  }
  .error {
    color: var(--victim);
  }
  .actions {
    display: flex;
    gap: 10px;
  }
  button {
    font: inherit;
    padding: 8px 14px;
    border-radius: 999px;
    border: 1.5px solid var(--lapis);
    background: none;
    color: var(--lapis);
  }
  button:disabled {
    opacity: 0.5;
  }
  a {
    color: var(--lapis);
  }
</style>
