// Checks that the build (dist/) is an installable, offline-capable PWA.
// Usage: node scripts/check-dist.mjs [dir]   (default: dist)
// Exits with code 1 and a message as soon as anything is missing.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const BASE = '/enigmes-shahnameh/';
const problems = [];

const manifestPath = join(dist, 'manifest.webmanifest');
if (!existsSync(manifestPath)) {
  problems.push(`${manifestPath} is missing`);
} else {
  let m = null;
  try {
    m = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (e) {
    problems.push(`${manifestPath} is not valid JSON: ${e.message}`);
  }
  if (m) {
    const expect = (key, want) => {
      if (m[key] !== want) problems.push(`manifest: ${key} = ${JSON.stringify(m[key])}, expected ${JSON.stringify(want)}`);
    };
    expect('name', 'Énigmes du Shahnameh');
    expect('short_name', 'Énigmes');
    expect('display', 'standalone');
    expect('orientation', 'portrait');
    expect('start_url', BASE);
    expect('scope', BASE);
    const sizes = (m.icons ?? []).flatMap((i) => String(i.sizes ?? '').split(/\s+/));
    for (const s of ['192x192', '512x512']) {
      if (!sizes.includes(s)) problems.push(`manifest: no ${s} icon`);
    }
  }
}

const swPath = join(dist, 'sw.js');
if (!existsSync(swPath)) {
  problems.push(`${swPath} is missing`);
} else {
  const sw = readFileSync(swPath, 'utf8');
  for (const url of ['index.html', 'icons/apple-touch-icon.png']) {
    const re = new RegExp(`url:\\s*["']${url.replace(/[.]/g, '\\.')}["']`);
    if (!re.test(sw)) problems.push(`sw.js: ${url} is not in the precache list`);
  }
  // « Nouvelle version disponible » sends SKIP_WAITING: the worker must skip waiting on that message,
  // and only then (anywhere else, an update would take over open pages by itself).
  if (!/"SKIP_WAITING"[^}]*self\.skipWaiting\(\)/.test(sw)) problems.push('sw.js: no SKIP_WAITING message listener');
  else if (sw.split('skipWaiting').length !== 2) problems.push('sw.js: skipWaiting() is called outside the SKIP_WAITING listener');
}

if (problems.length) {
  for (const p of problems) console.error(`check-dist: FAIL — ${p}`);
  process.exit(1);
}
console.log('check-dist: OK');
