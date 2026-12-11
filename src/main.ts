import { mount } from 'svelte';
import { createStore } from './game/storage';
import { PuzzleSupply } from './game/supply';
import App from './ui/App.svelte';
import './ui/theme.css';
import { generateInWorker } from './worker/client';

// The service worker caches the whole game. An update never reloads the page:
// it waits (no skipWaiting) and takes over at the next launch.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
}

const store = createStore();
const supply = new PuzzleSupply(store, generateInWorker);
const app = mount(App, { target: document.getElementById('app')!, props: { store, supply } });

export default app;
