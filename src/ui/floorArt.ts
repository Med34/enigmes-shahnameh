// SVG patterns for the room floors (from the validated "Sols" mockup). Each returns one seamless tile in
// user space units (a board cell is 100 units); grass, flagstone, tiles, carpet and brick take the room colour.
import { createRng, type Rng } from '../engine/rng';
import type { Floor } from './floors';
import type { RoomColour } from './palette';

export interface FloorTile {
  width: number;
  height: number;
  /** SVG markup of the tile, explicit closing tags, no text from outside this module. */
  body: string;
}

const hex = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** `a` moved a fraction `t` of the way towards `b`. */
function mix(a: string, b: string, t: number): string {
  const pb = hex(b);
  return '#' + hex(a).map((x, i) => Math.round(x + (pb[i] - x) * t).toString(16).padStart(2, '0')).join('');
}

/** Lightens (t > 0) or darkens (t < 0). */
const shade = (c: string, t: number): string => (t > 0 ? mix(c, '#ffffff', t) : mix(c, '#000000', -t));

/** One decimal at most, so the markup is identical on every run. */
const n = (v: number): number => Math.round(v * 10) / 10;

/** Inclusive integer in [a, b]. */
const between = (rng: Rng, a: number, b: number): number => a + rng.int(b - a + 1);

/** Offsets at which a shape of reach `e` around (x, y) must be drawn again so the tile wraps without seams. */
function wraps(x: number, y: number, e: number, w: number, h: number): [number, number][] {
  const xs = [0, ...(x - e < 0 ? [w] : []), ...(x + e > w ? [-w] : [])];
  const ys = [0, ...(y - e < 0 ? [h] : []), ...(y + e > h ? [-h] : [])];
  return xs.flatMap((dx) => ys.map((dy) => [dx, dy] as [number, number]));
}

function grass(colour: RoomColour): FloorTile {
  const rng = createRng(1);
  const out = ['<rect width="200" height="200" fill="#a6c873"></rect><g fill="#98bd65" opacity=".8">'];
  for (let i = 0; i < 9; i++) {
    const [x, y, rx, ry] = [between(rng, 0, 200), between(rng, 0, 200), between(rng, 14, 30), between(rng, 10, 22)];
    for (const [dx, dy] of wraps(x, y, rx, 200, 200)) out.push(`<ellipse cx="${x + dx}" cy="${y + dy}" rx="${rx}" ry="${ry}"></ellipse>`);
  }
  out.push('</g><g stroke="#7ea24e" stroke-width="2" stroke-linecap="round" fill="none">');
  for (let i = 0; i < 46; i++) {
    const [x, y] = [between(rng, 4, 196), between(rng, 6, 196)];
    out.push(`<path d="M${x} ${y}l-2 -6M${x} ${y}l2 -7M${x} ${y}l5 -5"></path>`);
  }
  out.push('</g><g stroke="#cfe5a6" stroke-width="1.4" stroke-linecap="round" fill="none">');
  for (let i = 0; i < 16; i++) out.push(`<path d="M${between(rng, 4, 196)} ${between(rng, 6, 196)}l1 -5"></path>`);
  out.push('</g>');
  const flower = shade(colour.band, 0.25);
  for (let i = 0; i < 6; i++) {
    const [x, y] = [between(rng, 10, 190), between(rng, 10, 190)];
    out.push(
      `<g transform="translate(${x} ${y})" fill="${flower}"><circle cx="-2.6" cy="0" r="2.4"></circle><circle cx="2.6" cy="0" r="2.4"></circle>` +
        '<circle cx="0" cy="-2.6" r="2.4"></circle><circle cx="0" cy="2.6" r="2.4"></circle><circle r="1.7" fill="#f7e08a"></circle></g>',
    );
  }
  return { width: 200, height: 200, body: out.join('') };
}

function flagstone(colour: RoomColour): FloorTile {
  const rng = createRng(2);
  const stone = mix('#e4d7b8', colour.field, 0.3);
  const out = [`<rect width="200" height="200" fill="${mix('#a08b66', colour.band, 0.12)}"></rect>`];
  let y = 0;
  for (const h of [52, 48, 50, 50]) {
    let x = -between(rng, 0, 30);
    while (x < 200) {
      const w = between(rng, 44, 74);
      const fill = shade(stone, rng.pick([0.12, 0, -0.05, 0.06]));
      // A stone across the tile edge is drawn on both sides, so the tile wraps.
      for (const dx of x < 0 || x + w > 200 ? [0, -200, 200] : [0]) {
        out.push(`<rect x="${n(x + dx + 1.5)}" y="${n(y + 1.5)}" width="${w - 3}" height="${h - 3}" rx="5" fill="${fill}"></rect>`);
        out.push(`<path d="M${x + dx + 5} ${n(y + 3.5)}h${w - 10}" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"></path>`);
      }
      x += w;
    }
    y += h;
  }
  out.push(`<g fill="${shade(stone, -0.18)}" opacity=".45">`);
  for (let i = 0; i < 22; i++) out.push(`<circle cx="${between(rng, 0, 200)}" cy="${between(rng, 0, 200)}" r="${rng.pick([1, 1.3, 1.6])}"></circle>`);
  out.push('</g>');
  return { width: 200, height: 200, body: out.join('') };
}

function tiles(colour: RoomColour): FloorTile {
  const star = 'M25 5 L30 17 L43 13 L36 25 L43 37 L30 33 L25 45 L20 33 L7 37 L14 25 L7 13 L20 17Z';
  return {
    width: 50,
    height: 50,
    body:
      '<rect width="50" height="50" fill="#f6eedb"></rect>' +
      `<path d="${star}" fill="${colour.field}" stroke="${colour.band}" stroke-width="1.1" stroke-opacity=".7" stroke-linejoin="round"></path>` +
      `<circle cx="25" cy="25" r="4" fill="#e1b552" stroke="${colour.band}" stroke-width=".8"></circle>` +
      `<g fill="${shade(colour.band, 0.3)}" opacity=".8"><path d="M0 0h8a8 8 0 0 1 -8 8z"></path><path d="M50 0h-8a8 8 0 0 0 8 8z"></path>` +
      '<path d="M0 50h8a8 8 0 0 0 -8 -8z"></path><path d="M50 50h-8a8 8 0 0 1 8 -8z"></path></g>' +
      '<rect x=".4" y=".4" width="49.2" height="49.2" fill="none" stroke="#d6c6a0" stroke-width=".8"></rect>',
  };
}

function mosaic(): FloorTile {
  return {
    width: 50,
    height: 50,
    body:
      '<rect width="50" height="50" fill="#5fb9bd"></rect>' +
      '<path d="M25 5 L30 20 L45 25 L30 30 L25 45 L20 30 L5 25 L20 20Z" fill="#f3ead2"></path>' +
      '<circle cx="25" cy="25" r="4.5" fill="#d9663b"></circle>' +
      '<g fill="#2f8a90"><circle cx="0" cy="0" r="6"></circle><circle cx="50" cy="0" r="6"></circle><circle cx="0" cy="50" r="6"></circle><circle cx="50" cy="50" r="6"></circle></g>' +
      '<rect x=".4" y=".4" width="49.2" height="49.2" fill="none" stroke="#3c9aa0" stroke-width=".8"></rect>',
  };
}

function rock(): FloorTile {
  const rng = createRng(3);
  const out = ['<rect width="200" height="200" fill="#8f8374"></rect>'];
  for (let i = 0; i < 11; i++) {
    const [cx, cy, s] = [between(rng, 0, 200), between(rng, 0, 200), between(rng, 16, 30)];
    const pts: [number, number][] = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 2 * Math.PI + rng.next() * 0.5;
      const r = s * (0.7 + rng.next() * 0.3);
      pts.push([r * Math.cos(a), r * 0.75 * Math.sin(a)]);
    }
    const fill = rng.pick(['#a49886', '#9b8f7e', '#ab9f8c']);
    for (const [dx, dy] of wraps(cx, cy, s, 200, 200)) {
      const points = pts.map(([px, py]) => `${n(cx + dx + px)},${n(cy + dy + py)}`).join(' ');
      out.push(`<polygon points="${points}" fill="${fill}" stroke="#776b5d" stroke-width="1.5" stroke-linejoin="round"></polygon>`);
    }
  }
  out.push('<g stroke="#6c6154" stroke-width="1.6" fill="none" stroke-linecap="round">');
  for (let i = 0; i < 7; i++) {
    const [x, y] = [between(rng, 0, 200), between(rng, 0, 200)];
    out.push(`<path d="M${x} ${y}l${between(rng, -10, 10)} ${between(rng, 6, 12)}l${between(rng, -8, 8)} ${between(rng, 6, 12)}"></path>`);
  }
  out.push('</g>');
  return { width: 200, height: 200, body: out.join('') };
}

function straw(): FloorTile {
  const rng = createRng(4);
  const out = ['<rect width="100" height="100" fill="#e2c678"></rect><g stroke="#c2a24c" stroke-width="1.7" stroke-linecap="round">'];
  for (let i = 0; i < 34; i++) {
    const [x, y] = [between(rng, 0, 100), between(rng, 0, 100)];
    out.push(`<path d="M${x} ${y}l${between(rng, 10, 22)} ${between(rng, -8, 8)}"></path>`);
  }
  out.push('</g><g stroke="#f3e2a8" stroke-width="1.3" stroke-linecap="round">');
  for (let i = 0; i < 12; i++) {
    const [x, y] = [between(rng, 0, 100), between(rng, 0, 100)];
    out.push(`<path d="M${x} ${y}l${between(rng, 10, 18)} ${between(rng, -6, 6)}"></path>`);
  }
  out.push('</g>');
  return { width: 100, height: 100, body: out.join('') };
}

function carpet(colour: RoomColour): FloorTile {
  return {
    width: 50,
    height: 50,
    body:
      `<rect width="50" height="50" fill="${colour.field}"></rect>` +
      `<path d="M25 0 L50 25 L25 50 L0 25Z" fill="none" stroke="${colour.band}" stroke-opacity=".45" stroke-width="1.4"></path>` +
      `<path d="M25 15 L35 25 L25 35 L15 25Z" fill="${colour.band}" opacity=".7"></path>` +
      '<circle cx="25" cy="25" r="3" fill="#e1b552"></circle>' +
      '<g fill="#fff" opacity=".45"><circle cx="0" cy="0" r="2"></circle><circle cx="50" cy="0" r="2"></circle><circle cx="0" cy="50" r="2"></circle><circle cx="50" cy="50" r="2"></circle></g>',
  };
}

function brick(colour: RoomColour): FloorTile {
  const base = mix('#c97a52', colour.field, 0.45);
  const [b0, b1, b2, b3] = [0, -0.06, 0.07, -0.03].map((t) => shade(base, t));
  return {
    width: 100,
    height: 50,
    body:
      `<rect width="100" height="50" fill="${mix('#9a5d3d', colour.band, 0.2)}"></rect>` +
      `<rect x="1.5" y="1.5" width="47" height="22" rx="1.5" fill="${b0}"></rect><rect x="51.5" y="1.5" width="47" height="22" rx="1.5" fill="${b1}"></rect>` +
      `<rect x="-23.5" y="26.5" width="47" height="22" rx="1.5" fill="${b2}"></rect><rect x="26.5" y="26.5" width="47" height="22" rx="1.5" fill="${b3}"></rect>` +
      `<rect x="76.5" y="26.5" width="47" height="22" rx="1.5" fill="${b2}"></rect>` +
      '<path d="M4 4h42M54 4h42M29 29h42M79 29h20M0 29h20" stroke="#fff" stroke-opacity=".25" stroke-width="1.3"></path>',
  };
}

function earth(): FloorTile {
  const rng = createRng(5);
  const out = ['<rect width="200" height="200" fill="#c9a571"></rect><g fill="#b8935e" opacity=".8">'];
  for (let i = 0; i < 10; i++) {
    const [x, y, rx, ry] = [between(rng, 0, 200), between(rng, 0, 200), between(rng, 16, 34), between(rng, 8, 18)];
    for (const [dx, dy] of wraps(x, y, rx, 200, 200)) out.push(`<ellipse cx="${x + dx}" cy="${y + dy}" rx="${rx}" ry="${ry}"></ellipse>`);
  }
  out.push('</g>');
  for (let i = 0; i < 30; i++) {
    const [x, y] = [between(rng, 0, 200), between(rng, 0, 200)];
    const fill = rng.pick(['#a7835a', '#e0c495', '#9b7a52']);
    out.push(`<ellipse cx="${x}" cy="${y}" rx="${rng.pick([1.6, 2.2, 3])}" ry="${rng.pick([1.2, 1.6, 2])}" fill="${fill}"></ellipse>`);
  }
  return { width: 200, height: 200, body: out.join('') };
}

const DRAW: Record<Floor, (colour: RoomColour) => FloorTile> = { grass, earth, flagstone, tiles, mosaic, rock, straw, carpet, brick };

/** One repeating tile of `floor`, in the colours of the room it covers. */
export const floorPattern = (floor: Floor, colour: RoomColour): FloorTile => DRAW[floor](colour);
