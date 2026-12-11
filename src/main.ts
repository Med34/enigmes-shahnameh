import { mount } from 'svelte';
import App from './ui/App.svelte';
import './ui/theme.css';

// The service worker caches the whole game. An update never reloads the page:
// it waits (no skipWaiting) and takes over at the next launch.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
}

const app = mount(App, { target: document.getElementById('app')! });

export default app;
