# Énigmes du Shahnameh

A logic deduction game set in the world of the *Shahnameh*, Ferdowsi's *Book of Kings*. The rules follow the classic
"who was where" murder-mystery grid (in the style of Murdoku); the setting, characters and décor come from Persian
miniatures. The game is in French.

**Play:** <https://med34.github.io/enigmes-shahnameh/>

> Work in progress. The installable, offline-capable shell is live; the puzzle generator and the game screens are
> being built.

## The game

- The map is an N×N grid split into rooms. Some cells hold objects: some can be stood on (rug, cushion), others
  block the cell (pool, column, cypress, fire altar).
- There are N people: N−1 suspects and one victim. Exactly one person stands in each row and each column.
- Every person, the victim included, gives one clue about where they were.
- The murderer is the only suspect in the same room as the victim.
- Each puzzle has exactly one solution, reachable by deduction alone, without guessing.

Puzzles are generated on the device, without limit, at three levels: medium (6×6), hard (7×7) and expert (9×9).
A built-in solver that reasons like a player rates each puzzle, so the level label matches the reasoning it takes.

## Install on iPhone

1. Open the link above in Safari and wait for « Prêt hors ligne ✓ ».
2. Share → *Add to Home Screen*.
3. Open it once from the icon while online. From then on it works in airplane mode.

Everything is stored on the phone (`localStorage`); there is no server and no account. Updates download in the
background and apply at the next launch, never in the middle of a game.

## Development

Requires Node.js 26.

```sh
npm install
npm run dev          # local dev server
npm run check        # type-check (TypeScript + Svelte)
npm test             # unit and UI tests (Vitest)
npm run build        # production build in dist/
npm run check:dist   # checks the PWA manifest and service worker in dist/
```

Stack: Vite, Svelte 5, TypeScript, vite-plugin-pwa (Workbox), Vitest. Every push to `main` runs the checks above
and deploys to GitHub Pages (`.github/workflows/deploy.yml`); if any step fails, the site is left unchanged.

`python3 -I scripts/make_icons.py` (needs Pillow) regenerates the app icons.

## Image credits

Character portraits are details from the *Shahnama* of Shah Tahmasp (Tabriz, c. 1525–1535), from the Wikimedia
Commons category *Details of figures from the Shahnama of Shah Tahmasp*. Public domain. The full credits list is
shown in the game's « À propos » screen.
