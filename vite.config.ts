import { svelte } from '@sveltejs/vite-plugin-svelte';
import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const BASE = '/enigmes-shahnameh/';

/** Shown on the home screen: date and hash of the commit being built, e.g. "11/12/2026 18:40 · f34bcff". */
function appVersion(): string {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cd · %h', '--date=format:%d/%m/%Y %H:%M'], { encoding: 'utf8' }).trim();
  } catch {
    return 'dev';
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  // Module worker (supported by Safari since iOS 15).
  worker: { format: 'es' },
  plugins: [
    svelte(),
    VitePWA({
      // 'prompt': an update never reloads the page by itself. It waits, and takes over at the next
      // launch or when the player taps « Nouvelle version disponible » (src/pwa.ts).
      registerType: 'prompt',
      includeManifestIcons: false, // already matched by globPatterns
      injectRegister: false,
      manifest: {
        name: 'Énigmes du Shahnameh',
        short_name: 'Énigmes',
        description: 'Énigmes de déduction dans le décor du Livre des Rois.',
        lang: 'fr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f3e6c8',
        theme_color: '#1f3f7a',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp}'],
        maximumFileSizeToCacheInBytes: 5_000_000,
        navigateFallback: 'index.html',
        // On the very first visit the open page comes under the service worker at once. For an
        // update, the new worker takes over the page as soon as the player applies it.
        clientsClaim: true,
      },
    }),
  ],
});
