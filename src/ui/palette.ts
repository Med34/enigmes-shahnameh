// Room tints, in the order rooms are numbered (the mockup's eight; a layout has at most 8 rooms).
export const ROOM_TINTS = ['#ecd0bd', '#cfe3cf', '#f2d79a', '#d9cfe8', '#c6d6ee', '#e3d6b8', '#f0c9a8', '#d8e2c2'];

export const roomTint = (room: number): string => ROOM_TINTS[room % ROOM_TINTS.length];
