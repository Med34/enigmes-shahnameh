// Floor plans: size-1 connected rooms grown from random seeds, then objects on about a quarter of the cells.
import { colOf, neighbours4, rowOf } from './grid';
import type { PlaceDef } from './places';
import type { Rng } from './rng';
import { WALKABLE, type Layout, type ObjectKind } from './types';

const MIN_ROOM_CELLS = 3;
const OBJECT_SHARE = 0.25;
const MIN_WALKABLE_PER_LINE = 2;

export function generateLayout(rng: Rng, size: number, place: PlaceDef): Layout {
  const roomCount = size - 1;
  if (place.rooms.length < roomCount) throw new Error(`place ${place.id} has fewer than ${roomCount} rooms`);
  const roomOf = growRooms(rng, size, roomCount);
  const rooms = rng.shuffle([...place.rooms]).slice(0, roomCount).map((r) => ({ ...r }));
  const objects = placeObjects(rng, size, place);
  return { size, placeId: place.id, roomOf, rooms, objects };
}

/** Grows `count` rooms one adjacent cell at a time; starts over (same rng) until every room has enough cells. */
function growRooms(rng: Rng, size: number, count: number): number[] {
  const cells = size * size;
  for (;;) {
    const roomOf = new Array<number>(cells).fill(-1);
    const seeds = rng.shuffle(Array.from({ length: cells }, (_, i) => i)).slice(0, count);
    const members: number[][] = seeds.map((s, k) => {
      roomOf[s] = k;
      return [s];
    });
    let free = cells - count;
    while (free > 0) {
      // Rooms that can still grow; picking among them uniformly keeps sizes from running away.
      const growable = members.map((_, k) => k).filter((k) => frontier(members[k], roomOf, size).length > 0);
      const k = rng.pick(growable);
      const cell = rng.pick(frontier(members[k], roomOf, size));
      roomOf[cell] = k;
      members[k].push(cell);
      free--;
    }
    if (members.every((m) => m.length >= MIN_ROOM_CELLS)) return roomOf;
  }
}

function frontier(member: number[], roomOf: number[], size: number): number[] {
  const out = new Set<number>();
  for (const i of member) for (const j of neighbours4(i, size)) if (roomOf[j] === -1) out.add(j);
  return [...out].sort((a, b) => a - b);
}

/** Puts objects on ~25% of the cells, half walkable, half blocking; retries until every line keeps 2 walkable cells. */
function placeObjects(rng: Rng, size: number, place: PlaceDef): (ObjectKind | null)[] {
  const cells = size * size;
  const total = Math.round(cells * OBJECT_SHARE);
  const blocking = Math.floor(total / 2);
  const walkKinds = weighted(place, true);
  const blockKinds = weighted(place, false);
  for (;;) {
    const objects = new Array<ObjectKind | null>(cells).fill(null);
    const spots = rng.shuffle(Array.from({ length: cells }, (_, i) => i)).slice(0, total);
    spots.forEach((cell, n) => {
      objects[cell] = draw(rng, n < blocking ? blockKinds : walkKinds);
    });
    if (linesKeepWalkable(objects, size)) return objects;
  }
}

function weighted(place: PlaceDef, walkable: boolean): [ObjectKind, number][] {
  const kinds = (Object.keys(WALKABLE) as ObjectKind[]).filter((k) => WALKABLE[k] === walkable);
  const list = kinds.map((k) => [k, place.objectWeights[k] ?? 0] as [ObjectKind, number]).filter(([, w]) => w > 0);
  return list.length > 0 ? list : kinds.map((k) => [k, 1]);
}

function draw(rng: Rng, kinds: [ObjectKind, number][]): ObjectKind {
  let x = rng.next() * kinds.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of kinds) {
    x -= w;
    if (x < 0) return k;
  }
  return kinds[kinds.length - 1][0];
}

function linesKeepWalkable(objects: (ObjectKind | null)[], size: number): boolean {
  const rows = new Array<number>(size).fill(0);
  const cols = new Array<number>(size).fill(0);
  objects.forEach((o, i) => {
    if (o === null || WALKABLE[o]) {
      rows[rowOf(i, size)]++;
      cols[colOf(i, size)]++;
    }
  });
  return rows.every((n) => n >= MIN_WALKABLE_PER_LINE) && cols.every((n) => n >= MIN_WALKABLE_PER_LINE);
}
