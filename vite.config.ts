import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const BASE = '/enigmes-shahnameh/';

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  // Module worker (supported by Safari since iOS 15).
  worker: { format: 'es' },
  plugins: [
    svelte(),
    VitePWA({
      // 'prompt': an update never reloads the page by itself. updateSW is never called,
      // so a new version takes over at the next launch.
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
        // Only matters on the very first visit (no page is controlled yet): the open page comes
        // under the service worker at once. Without skipWaiting, an update still waits for the
        // next launch.
        clientsClaim: true,
      },
    }),
  ],
});
