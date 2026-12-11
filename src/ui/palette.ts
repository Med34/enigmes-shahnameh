// Room tints, in the order rooms are numbered (the mockup's eight; a layout has at most 8 rooms).
export const ROOM_TINTS = ['#ecd0bd', '#cfe3cf', '#f2d79a', '#d9cfe8', '#c6d6ee', '#e3d6b8', '#f0c9a8', '#d8e2c2'];

export const roomTint = (room: number): string => ROOM_TINTS[room % ROOM_TINTS.length];

/** A room's colours on the carpet board: `field` tints its floor, `band` edges it. */
export interface RoomColour {
  field: string;
  band: string;
}

/** In the order rooms are numbered; a layout has at most 8 rooms. */
export const ROOM_COLOURS: readonly RoomColour[] = [
  { field: '#d99a7a', band: '#8e2f1d' },
  { field: '#8fbf9c', band: '#2f6b47' },
  { field: '#e7c25f', band: '#9a6a12' },
  { field: '#a998c8', band: '#4f3d7a' },
  { field: '#86a8d6', band: '#1f3f7a' },
  { field: '#cdb284', band: '#6b4f25' },
  { field: '#e4a3b4', band: '#7a2443' },
  { field: '#b9c97e', band: '#4d5a1c' },
];

export const roomColour = (room: number): RoomColour => ROOM_COLOURS[room % ROOM_COLOURS.length];
