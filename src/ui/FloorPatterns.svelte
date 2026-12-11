<script lang="ts">
  // The floor of each room of the current puzzle, as <pattern id="floor-<k>"> used by the board and the legend.
  import type { Room } from '../engine/types';
  import { floorPattern } from './floorArt';
  import { floorOf } from './floors';
  import { roomColour } from './palette';

  let { rooms }: { rooms: Room[] } = $props();

  // Only ids, floor names and generated drawings go into this markup, never a room name.
  const markup = $derived(
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      rooms
        .map((room, k) => {
          const floor = floorOf(room.name);
          const tile = floorPattern(floor, roomColour(k));
          return `<pattern id="floor-${k}" data-floor="${floor}" width="${tile.width}" height="${tile.height}" patternUnits="userSpaceOnUse">${tile.body}</pattern>`;
        })
        .join('') +
      '</defs></svg>',
  );
</script>

<div class="floor-defs">{@html markup}</div>

<style>
  .floor-defs {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
  }
</style>
