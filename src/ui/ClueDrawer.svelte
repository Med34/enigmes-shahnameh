<script lang="ts">
  // The testimony of the selected person; pulled up (or "Tous les indices" tapped), every testimony.
  interface Props {
    names: string[];
    faces: string[];
    /** Testimony of each person, already in French. */
    texts: string[];
    victim: number;
    selected: number | null;
    onPick: (person: number) => void;
  }
  let { names, faces, texts, victim, selected, onPick }: Props = $props();

  let open = $state(false);
  let startY: number | null = null;

  /** A vertical swipe of 24 px or more opens (up) or closes (down) the full list. */
  function down(e: PointerEvent) {
    startY = e.clientY;
  }
  function up(e: PointerEvent) {
    if (startY === null) return;
    const dy = e.clientY - startY;
    startY = null;
    if (dy <= -24) open = true;
    else if (dy >= 24) open = false;
  }

  function pick(p: number) {
    onPick(p);
    open = false;
  }
</script>

<div class="drawer" data-testid="drawer" onpointerdown={down} onpointerup={up} role="region" aria-label="Dépositions">
  <div class="handle"></div>
  {#if selected !== null}
    <div class="dr-row">
      <span class="tok" class:victim={selected === victim} style="background-image:url({faces[selected]})"></span>
      <div>
        <div class="dr-n">{names[selected]}{selected === victim ? ' (la victime)' : ''}</div>
        <div class="dr-c">«&nbsp;{texts[selected]}&nbsp;»</div>
      </div>
    </div>
  {:else}
    <p class="dr-c empty">Touche un portrait pour lire sa déposition.</p>
  {/if}
  <button class="dr-more" onclick={() => (open = true)}>Tous les indices ({texts.length}) ⌃</button>
</div>

{#if open}
  <button class="backdrop" aria-label="Fermer la liste des indices" onclick={() => (open = false)}></button>
  <div class="sheet" onpointerdown={down} onpointerup={up} role="dialog" aria-label="Tous les indices" tabindex="-1">
    <button class="handle-btn" aria-label="Fermer" onclick={() => (open = false)}><span class="handle"></span></button>
    <ul>
      {#each texts as text, p (p)}
        <li>
          <button class="row" class:sel={selected === p} onclick={() => pick(p)}>
            <span class="tok small" class:victim={p === victim} style="background-image:url({faces[p]})"></span>
            <span>
              <span class="dr-n">{names[p]}{p === victim ? ' (la victime)' : ''}</span>
              <span class="dr-c">«&nbsp;{text}&nbsp;»</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </div>
{/if}

<style>
  .drawer {
    margin: 8px 4px 0;
    background: rgba(255, 250, 235, 0.85);
    border: 1px solid #b8862b88;
    border-radius: 16px;
    padding: 6px 12px 10px;
    box-shadow: 0 -2px 10px rgba(91, 59, 26, 0.12);
    touch-action: none;
  }
  .handle {
    display: block;
    width: 36px;
    height: 4px;
    border-radius: 2px;
    background: #b8862b88;
    margin: 0 auto 8px;
  }
  .dr-row {
    display: flex;
    gap: 12px;
    align-items: center;
    min-height: 44px;
  }
  .tok {
    display: inline-block;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background-size: cover;
    background-position: center;
    flex: none;
    box-shadow: 0 0 0 2px var(--gold), 0 1px 3px rgba(0, 0, 0, 0.4);
  }
  .tok.small {
    width: 34px;
    height: 34px;
  }
  .tok.victim {
    box-shadow: 0 0 0 2px var(--victim), 0 1px 3px rgba(0, 0, 0, 0.4);
  }
  .dr-n {
    display: block;
    font-weight: 700;
    color: var(--lapis);
    font-size: 15px;
  }
  .dr-c {
    display: block;
    font-size: 14px;
    line-height: 1.35;
    font-style: italic;
  }
  .dr-c.empty {
    margin: 0;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--muted);
  }
  .dr-more {
    display: block;
    width: 100%;
    margin-top: 8px;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-size: 12px;
    color: var(--muted);
    text-align: center;
  }
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 10;
    border: 0;
    background: rgba(59, 42, 23, 0.25);
  }
  .sheet {
    position: fixed;
    z-index: 11;
    left: max(4px, calc(50% - 192px));
    right: max(4px, calc(50% - 192px));
    bottom: calc(env(safe-area-inset-bottom) + 70px);
    max-height: 72dvh;
    overflow-y: auto;
    background: #fbf3df;
    border: 1px solid #b8862b88;
    border-radius: 16px;
    padding: 6px 10px 10px;
    box-shadow: 0 -4px 18px rgba(91, 59, 26, 0.25);
  }
  .handle-btn {
    display: block;
    width: 100%;
    padding: 4px 0 2px;
    border: 0;
    background: none;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .row {
    display: flex;
    gap: 10px;
    align-items: center;
    width: 100%;
    padding: 7px 4px;
    border: 0;
    border-bottom: 1px solid #b8862b33;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
  }
  .row.sel {
    background: #b8862b1f;
    border-radius: 10px;
  }
</style>
