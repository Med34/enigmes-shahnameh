<script lang="ts">
  // A small compass rose beside the title: the north is at the top of the plan, as direction clues assume.
  const ARMS = [
    { angle: 0, dark: '#8e2f1d', light: '#d99a7a' },
    { angle: 90, dark: '#1f3f7a', light: '#86a8d6' },
    { angle: 180, dark: '#1f3f7a', light: '#86a8d6' },
    { angle: 270, dark: '#1f3f7a', light: '#86a8d6' },
  ];
</script>

<svg class="compass" viewBox="-50 -50 100 100" role="img" aria-label="Rose des vents : le nord est en haut">
  <circle r="16" fill="#fbf3df" stroke="#e1b552" stroke-width="2.5" />
  {#each ARMS as arm (arm.angle)}
    <g transform="rotate({arm.angle})">
      <polygon points="0,-25 6,-6 0,0" fill={arm.dark} />
      <polygon points="0,-25 -6,-6 0,0" fill={arm.light} />
    </g>
  {/each}
  <circle r="3" fill="#e1b552" />
  <g class="letters" text-anchor="middle" dominant-baseline="central">
    <text y="-39" font-size="21" class="north">N</text>
    <text y="40" font-size="18">S</text>
    <text x="39" font-size="18">E</text>
    <text x="-39" font-size="18">O</text>
  </g>
</svg>

<style>
  .compass {
    position: absolute;
    right: 2px;
    top: 50%;
    /* A little above centre: the S stays clear of the board's outer frame, the N of the clock. */
    transform: translateY(calc(-50% - 4px));
    width: 44px;
    height: 44px;
    pointer-events: none;
  }
  .letters {
    font-family: var(--serif);
    font-weight: 700;
    fill: #3b2a17;
  }
  .north {
    fill: #8e2f1d;
  }
</style>
