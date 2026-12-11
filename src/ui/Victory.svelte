<script lang="ts">
  // The verdict was right: the murderer, a manuscript page, time, checks and streak.
  import { FOLIOS, folioUrl } from '../data/credits';
  import type { GameState } from '../game/state';
  import type { LevelStats } from '../game/stats';
  import { castOf } from './cast';
  import { formatTime } from './format';

  interface Props {
    game: GameState;
    /** The level's stats, this win included. */
    stats: LevelStats;
    onNext: () => void;
  }
  let { game, stats, onNext }: Props = $props();

  const murderer = $derived(castOf(game.puzzle)[game.puzzle.murderer]);
  const folio = $derived(FOLIOS[game.puzzle.seed % FOLIOS.length]);
</script>

<div class="screen victory">
  <h1>Victoire</h1>
  <p class="verdict">
    {#if murderer.face}<span class="tok" style="background-image:url({murderer.face})"></span>{/if}
    <span>{murderer.name} était {murderer.gender === 'f' ? 'la coupable' : 'le coupable'}.</span>
  </p>
  <figure>
    <img src={folioUrl(folio.file)} alt={folio.caption} />
    <figcaption>{folio.caption}</figcaption>
  </figure>
  <dl>
    <div><dt>Temps</dt><dd>{formatTime(game.elapsedMs)}</dd></div>
    <div><dt>Vérifications</dt><dd>{game.checks}</dd></div>
    <div><dt>Série</dt><dd>{stats.streak}</dd></div>
  </dl>
  <button class="btn" onclick={onNext}>Nouvelle enquête</button>
  <a class="home" href="#/">Accueil</a>
</div>

<style>
  .victory {
    align-items: center;
    text-align: center;
  }
  h1 {
    align-self: stretch;
  }
  .verdict {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 17px;
    font-style: italic;
  }
  .tok {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background-size: cover;
    background-position: center;
    box-shadow: 0 0 0 2px var(--gold), 0 1px 3px rgba(0, 0, 0, 0.4);
    flex: none;
  }
  figure {
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-height: 0;
  }
  img {
    max-width: 100%;
    max-height: 44dvh;
    border: 3px double var(--frame);
    border-radius: 3px;
    box-shadow: 0 6px 18px rgba(59, 42, 23, 0.3);
  }
  figcaption {
    font-size: 11px;
    font-style: italic;
    color: var(--muted);
  }
  dl {
    margin: 0;
    display: flex;
    gap: 26px;
  }
  dt {
    font-size: 12px;
    color: var(--muted);
  }
  dd {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
    color: var(--lapis);
    font-variant-numeric: tabular-nums;
  }
  .home {
    font-size: 15px;
  }
</style>
