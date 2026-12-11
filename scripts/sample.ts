// Prints a generated puzzle as text, to check by hand that each level feels right.
// Usage: npm run sample -- <medium|hard|expert> <seed> [--solution]
import { clueText } from '../src/engine/clues';
import { generatePuzzle } from '../src/engine/generator';
import { LEVELS } from '../src/engine/levels';
import type { Level, ObjectKind } from '../src/engine/types';

// Type-checked with the app config, which has no Node types: declare the little this script uses.
declare const process: { argv: string[]; exit(code: number): never };

const CAST: [string, 'm' | 'f'][] = [
  ['Rostam', 'm'], ['Tahmineh', 'f'], ['Sohrab', 'm'], ['Rudabeh', 'f'], ['Zal', 'm'], ['Manijeh', 'f'],
  ['Bijan', 'm'], ['Gordafarid', 'f'], ['Giv', 'm'], ['Faranak', 'f'], ['Hajir', 'm'], ['Sindokht', 'f'],
];
const GLYPH: Record<ObjectKind, string> = { rug: '~', cushion: 'o', pool: '#', column: 'I', cypress: '^', altar: '*' };

const [level = 'medium', seedArg = '1', flag] = process.argv.slice(2);
if (!(level in LEVELS) || !Number.isInteger(Number(seedArg))) {
  console.error('usage: npm run sample -- <medium|hard|expert> <seed> [--solution]');
  process.exit(1);
}
const t = performance.now();
const p = generatePuzzle(level as Level, Number(seedArg), CAST.map(([name]) => name));
const ms = performance.now() - t;
const { size: n, roomOf, rooms, objects } = p.layout;
const gender = new Map(CAST);
const letter = (cell: number) => String.fromCharCode(97 + roomOf[cell]);

/** Map with walls between rooms; `mark(cell)` gives the second character of each cell. */
function draw(mark: (cell: number) => string): string {
  const lines: string[] = [];
  const border = (r: number) =>
    [...Array(n).keys()].map((c) => (r === 0 || r === n || roomOf[(r - 1) * n + c] !== roomOf[r * n + c] ? '+---' : '+   ')).join('') + '+';
  lines.push('     ' + [...Array(n).keys()].map((c) => ` ${c + 1}  `).join(''));
  for (let r = 0; r < n; r++) {
    lines.push('    ' + border(r));
    let row = ` ${r + 1}  `;
    for (let c = 0; c < n; c++) {
      const cell = r * n + c;
      row += (c === 0 || roomOf[cell - 1] !== roomOf[cell] ? '|' : ' ') + letter(cell) + mark(cell) + ' ';
    }
    lines.push(row + '|');
  }
  lines.push('    ' + border(n));
  return lines.join('\n');
}

console.log(`${p.title} — ${p.id} (${n}×${n}), generated in ${ms.toFixed(0)} ms`);
console.log(`rating: tier ${p.rating.maxTier}, ${p.rating.steps} steps (band ${LEVELS[level as Level].minTier}–${LEVELS[level as Level].maxTier})\n`);
console.log(draw((cell) => (objects[cell] ? GLYPH[objects[cell]] : ' ')));
console.log('\nrooms: ' + rooms.map((room, k) => `${String.fromCharCode(97 + k)} = ${room.name}`).join(', '));
console.log('objects: ~ rug, o cushion (walkable); # pool, I column, ^ cypress, * altar (blocking)\n');
const ctx = { layout: p.layout, names: p.people, genders: p.people.map((id) => gender.get(id) ?? 'm'), victim: p.victim };
console.log(`victim: ${p.people[p.victim]}`);
p.clues.forEach((clue, i) => console.log(`  ${i + 1}. ${p.people[i].padEnd(11)} ${clueText(clue, i, ctx)}`));

if (flag === '--solution') {
  const at = new Map(p.solution.map((cell, i) => [cell, String(i + 1)]));
  console.log(`\nsolution (murderer: ${p.people[p.murderer]}):\n` + draw((cell) => at.get(cell) ?? ' '));
}
