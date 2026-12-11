import { mount } from 'svelte';
import { createStore } from './game/storage';
import { PuzzleSupply } from './game/supply';
import { registerServiceWorker } from './pwa';
import App from './ui/App.svelte';
import './ui/theme.css';
import { updates } from './ui/updates.svelte';
import { generateInWorker } from './worker/client';

// The service worker caches the whole game. An update never reloads the page by itself: it waits,
// and the home screen offers it (« Nouvelle version disponible »).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const base = import.meta.env.BASE_URL;
  registerServiceWorker(navigator.serviceWorker, {
    url: `${base}sw.js`,
    scope: base,
    onUpdateReady: (apply) => (updates.apply = apply),
  }).catch(() => {}); // no service worker (private browsing…): the game still works online
}

const store = createStore();
const supply = new PuzzleSupply(store, generateInWorker);
const app = mount(App, { target: document.getElementById('app')!, props: { store, supply } });

export default app;
