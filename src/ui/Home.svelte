<script lang="ts">
  // Home: a manuscript page behind the title, one button per level, « Reprendre » under a level with a game in progress.
  import { FOLIOS, folioUrl } from '../data/credits';
  import { LEVELS } from '../engine/levels';
  import type { Level } from '../engine/types';
  import { LEVEL_NAMES } from './labels';
  import { updates } from './updates.svelte';

  interface Props {
    /** Levels with a game in progress. */
    saved: Record<Level, boolean>;
    onNew: (level: Level) => void;
  }
  let { saved, onNew }: Props = $props();

  const levels = Object.keys(LEVELS) as Level[];
  const folio = FOLIOS[Math.floor(Date.now() / 86_400_000) % FOLIOS.length]; // a different page each day

  // Ready once the service worker controls the page (everything is cached).
  let ready = $state(typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller);
  $effect(() => {
    const sw = navigator.serviceWorker;
    const onController = () => (ready = !!sw?.controller);
    sw?.addEventListener('controllerchange', onController);
    sw?.ready.then(onController);
    return () => sw?.removeEventListener('controllerchange', onController);
  });

  let updating = $state(false);
  function update() {
    updating = true;
    updates.apply?.();
  }
</script>

<div class="home" style="--page:url({folioUrl(folio.file)})">
  <div class="inner">
    <h1>Énigmes du Shahnameh</h1>
    <p class="tag">Énigmes de déduction dans le décor du Livre des Rois</p>

    <div class="levels">
      {#each levels as level (level)}
        <div class="lv">
          <button class="btn" onclick={() => onNew(level)}>{LEVEL_NAMES[level]} {LEVELS[level].size}×{LEVELS[level].size}</button>
          {#if saved[level]}
            <a class="resume" href="#/play/{level}">Reprendre</a>
          {/if}
        </div>
      {/each}
    </div>

    <nav>
      <a href="#/stats">Statistiques</a>
      <span aria-hidden="true">·</span>
      <a href="#/about">À propos</a>
    </nav>
    {#if updates.apply}
      <button class="btn update" disabled={updating} onclick={update}>{updating ? 'Mise à jour…' : 'Nouvelle version disponible'}</button>
    {/if}
    <p class="badge" class:ok={ready}>{ready ? 'Prêt hors ligne ✓' : 'Préparation…'}</p>
    <p class="version">Version {__APP_VERSION__}</p>
  </div>
</div>

<style>
  .home {
    flex: 1;
    display: flex;
    background:
      linear-gradient(rgba(243, 230, 200, 0.72), rgba(243, 230, 200, 0.86)),
      var(--page) center / cover no-repeat;
  }
  .inner {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 18px;
    padding: 24px 28px;
  }
  h1 {
    margin: 0;
    text-align: center;
    color: var(--title);
    font-size: 34px;
    line-height: 1.15;
    letter-spacing: 0.5px;
    text-shadow: 0 1px 0 #fbf3df;
  }
  .tag {
    margin: -6px 0 10px;
    text-align: center;
    font-style: italic;
    color: var(--muted);
    border-top: 2px solid var(--frame);
    padding-top: 10px;
  }
  .levels {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .lv {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .resume {
    font-size: 15px;
    font-style: italic;
    font-weight: 700;
  }
  nav {
    display: flex;
    justify-content: center;
    gap: 10px;
    margin-top: 10px;
    color: var(--muted);
  }
  .badge {
    margin: 0;
    text-align: center;
    font-size: 12px;
    font-style: italic;
    color: var(--muted);
  }
  .badge.ok {
    color: var(--lapis);
  }
  .update {
    height: 40px;
    font-size: 15px;
    background: var(--title);
  }
  .version {
    margin: -12px 0 0;
    text-align: center;
    font-size: 11px;
    color: var(--muted);
    opacity: 0.8;
  }
</style>
