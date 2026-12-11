import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { configDefaults, defineConfig } from 'vitest/config';

// `node` environment by default; `jsdom` for UI tests (tests/ui/**).
export default defineConfig({
  test: {
    // CI runs `npm test` even before the first test file exists.
    passWithNoTests: true,
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          // Engine tests search many puzzles: seconds of CPU, about twice as long on a CI runner.
          testTimeout: 30_000,
          include: ['tests/**/*.test.ts'],
          exclude: [...configDefaults.exclude, 'tests/ui/**'],
        },
      },
      {
        plugins: [svelte(), svelteTesting()],
        define: { __APP_VERSION__: JSON.stringify('test') },
        test: {
          name: 'ui',
          environment: 'jsdom',
          include: ['tests/ui/**/*.test.ts'],
        },
      },
    ],
  },
});
