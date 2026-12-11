<script lang="ts">
  // The rules in a few lines, and where every picture comes from.
  import { CREDITS } from '../data/credits';
</script>

<div class="screen">
  <a class="back" href="#/">‹ Accueil</a>
  <h1>À propos</h1>

  <h2>Les règles</h2>
  <ol>
    <li>Le plan est découpé en pièces. Chaque ligne et chaque colonne accueille exactement une personne.</li>
    <li>Tapis et coussins accueillent une personne ; bassins, colonnes, cyprès et autels du feu bloquent leur case.</li>
    <li>Chacun, victime comprise, a fait une déposition sur l'endroit où il se trouvait.</li>
    <li>Le nord est en haut du plan. « Plus au sud que Rostam » : sur une ligne plus basse que la sienne, pas forcément juste en dessous (de même pour le nord, l'est et l'ouest).</li>
    <li>« Juste à côté » d'un objet : sur une case qui le touche par un côté, dans la même pièce.</li>
    <li>Le coupable est le seul suspect qui se trouvait dans la même pièce que la victime.</li>
    <li>Place tout le monde, puis touche « Accuser » et désigne le coupable. Une seule solution, trouvable sans deviner.</li>
  </ol>
  <p class="gestures">
    Appui long sur une case : la barrer. ✎ : noter des suspects possibles. ✓ : entourer en rouge les personnes mal placées.
  </p>

  <h2>Les images</h2>
  <ul>
    {#each CREDITS as credit (credit.url)}
      <li>
        <span class="title">{credit.title}</span>
        <span class="meta">{credit.source} · {credit.license} · <a href={credit.url} target="_blank" rel="noopener">source</a></span>
      </li>
    {/each}
  </ul>
</div>

<style>
  h2 {
    margin: 4px 0 0;
    font-size: 18px;
    color: var(--lapis);
  }
  ol,
  ul {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    line-height: 1.4;
  }
  .gestures {
    margin: 0;
    font-size: 14px;
    font-style: italic;
    color: var(--muted);
  }
  .title {
    display: block;
  }
  .meta {
    display: block;
    font-size: 12px;
    color: var(--muted);
  }
</style>
