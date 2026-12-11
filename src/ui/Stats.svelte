<script lang="ts">
  // Per level: puzzles solved, best and mean time, current streak.
  import { LEVELS } from '../engine/levels';
  import type { Level } from '../engine/types';
  import { emptyStats, type LevelStats } from '../game/stats';
  import { formatTime } from './format';
  import { LEVEL_NAMES } from './labels';

  let { stats }: { stats: Partial<Record<Level, LevelStats>> } = $props();
  const levels = Object.keys(LEVELS) as Level[];
</script>

<div class="screen">
  <a class="back" href="#/">‹ Accueil</a>
  <h1>Statistiques</h1>
  {#each levels as level (level)}
    {@const s = stats[level] ?? emptyStats()}
    <section data-testid="stats-{level}">
      <h2>{LEVEL_NAMES[level]} {LEVELS[level].size}×{LEVELS[level].size}</h2>
      <dl>
        <dt>Énigmes résolues</dt>
        <dd>{s.solved}</dd>
        <dt>Meilleur temps</dt>
        <dd>{s.bestMs === null ? '—' : formatTime(s.bestMs)}</dd>
        <dt>Temps moyen</dt>
        <dd>{s.solved ? formatTime(s.totalMs / s.solved) : '—'}</dd>
        <dt>Série en cours</dt>
        <dd>{s.streak}</dd>
      </dl>
    </section>
  {/each}
</div>

<style>
  section {
    background: rgba(255, 250, 235, 0.7);
    border: 1px solid #b8862b88;
    border-radius: 14px;
    padding: 10px 16px 12px;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 17px;
    color: var(--lapis);
  }
  dl {
    margin: 0;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 4px 12px;
  }
  dd {
    margin: 0;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
</style>
