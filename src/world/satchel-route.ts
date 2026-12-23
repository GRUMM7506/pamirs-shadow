import type {RoomDef} from './room';

export const SATCHEL_ROOM='a_satchel';
export const SATCHEL_MASK=['011111','010000','110000','010000','011110'] as const;
export const SATCHEL_GATE='all:ab:wall,design:west';

export const SATCHEL_LAYOUT={
  step:[30,6,10],satchel:[149,74,78],start:[145,78],
  bag:[127,72],strap:[129,133,73],catch:[121,139,82],future:[163,166,0],
  toe:[136,141,76],retry:[136,139,79],east:[140,149,79],bagShelf:[121,128,73],
  stepSpine:{shaft:[43,46],treads:[11,13,16,19,22,25,28,31,34,37,40,43],mouth:[30,6,46,10],floor:45},
} as const;

export function isAuthoredSatchel(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===SATCHEL_ROOM&&r.x===-37&&r.y===-20&&r.w===6&&r.h===5&&r.footprint?.join('/')===SATCHEL_MASK.join('/');
}
