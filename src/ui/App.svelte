<script lang="ts">
  // Minimal page: checks installation and offline mode. #/bench opens the timing page.
  // (The full router comes with the game screens.)
  import Bench from './Bench.svelte';

  let route = $state(typeof location === 'undefined' ? '' : location.hash);
  let ready = $state(typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller);
  let online = $state(typeof navigator === 'undefined' ? true : navigator.onLine);

  $effect(() => {
    const sw = navigator.serviceWorker;
    const onController = () => (ready = !!sw?.controller);
    const onOnline = () => (online = true);
    const onOffline = () => (online = false);
    sw?.addEventListener('controllerchange', onController);
    sw?.ready.then(onController);
    const onHash = () => (route = location.hash);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      sw?.removeEventListener('controllerchange', onController);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('hashchange', onHash);
    };
  });
</script>

{#if route === '#/bench'}
  <Bench />
{:else}
  <main>
    <h1>Énigmes du Shahnameh</h1>
    <p class="badge" class:ok={ready}>{ready ? 'Prêt hors ligne ✓' : 'Préparation…'}</p>
    <p class="net">{online ? 'en ligne' : 'hors ligne'}</p>
  </main>
{/if}

<style>
  main {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 24px;
    text-align: center;
  }
  h1 {
    color: var(--title);
    font-size: 30px;
    letter-spacing: 0.5px;
    margin: 0;
    border-bottom: 2px solid var(--frame);
    padding-bottom: 8px;
  }
  .badge {
    margin: 8px 0 0;
    padding: 6px 14px;
    border-radius: 999px;
    border: 1.5px solid var(--frame);
    color: var(--muted);
  }
  .badge.ok {
    color: var(--lapis);
    border-color: var(--lapis);
  }
  .net {
    margin: 0;
    color: var(--muted);
    font-style: italic;
  }
</style>
