import type { RoomDef } from './room';

/** Постоянная подпорка в Капели. Старая тропа рядом остаётся проходимой. */
export const CAVE_BRACE = 'k_drip_braced';
export const CAVE_BRACE_X = 14;
export const CAVE_BRACE_Y = 12;
export const CAVE_BRACE_W = 3;

/** Authored anchors; the archived room keeps its own brace coordinates and Hold Up. */
export const DRIP_BRACE = {
  chock: {x:54,y:11}, deck: {x:57,y:12,width:CAVE_BRACE_W},
  rockMouth: {x:57,y:1,width:3},
} as const;

export const isAuthoredDrip = (room:RoomDef):boolean =>
  room.id==='k_drip' && room.x===-10 && room.y===11 && room.footprint?.join('/')==='1111/0001';
