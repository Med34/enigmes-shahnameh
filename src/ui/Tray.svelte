<script lang="ts">
  // The row of portraits under the board: pick someone to place, to read, or to accuse.
  interface Props {
    names: string[];
    faces: string[];
    placements: (number | null)[];
    selected: number | null;
    victim: number;
    accusing: boolean;
    onPick: (person: number) => void;
  }
  let { names, faces, placements, selected, victim, accusing, onPick }: Props = $props();
</script>

{#if accusing}
  <p class="hint">Désigne le coupable</p>
{/if}
<div class="tray" class:accusing>
  {#each names as name, p (p)}
    <button
      class="tr-i"
      class:used={!accusing && placements[p] !== null}
      class:sel={!accusing && selected === p}
      aria-label={name}
      aria-pressed={!accusing && selected === p}
      disabled={accusing && p === victim}
      onclick={() => onPick(p)}
    >
      <span class="tok" class:victim={p === victim} style="background-image:url({faces[p]})"></span>
      <span class="nm">{name.split(' ')[0]}</span>
    </button>
  {/each}
</div>

<style>
  .hint {
    margin: 8px 0 -6px;
    text-align: center;
    font-size: 14px;
    font-weight: 700;
    color: var(--victim);
    letter-spacing: 0.4px;
  }
  .tray {
    display: flex;
    justify-content: space-between;
    padding: 12px 6px 6px;
  }
  .tr-i {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    width: 40px;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
  .tok {
    display: inline-block;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background-size: cover;
    background-position: center;
    flex: none;
    box-shadow: 0 0 0 2px var(--gold), 0 1px 3px rgba(0, 0, 0, 0.4);
    transition: transform 0.12s;
  }
  .tok.victim {
    box-shadow: 0 0 0 2px var(--victim), 0 1px 3px rgba(0, 0, 0, 0.4);
  }
  .nm {
    font-size: 9px;
    color: var(--muted);
    white-space: nowrap;
    max-width: 40px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tr-i.used {
    opacity: 0.32;
  }
  .tr-i.sel .tok {
    box-shadow: 0 0 0 3px var(--lapis), 0 0 0 5px var(--gold);
    transform: translateY(-3px);
  }
  .tr-i:disabled {
    opacity: 0.32;
    cursor: default;
  }
</style>
