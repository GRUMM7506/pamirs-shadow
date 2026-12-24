import type {RoomDef} from './room';

export const TEA_ROOM='a_tea';
export const TEA_MASK=['11','10'] as const;
export const TEA_GATE='all:ab:wall,design:west';
export const TEA_LAYOUT={
  horn:[43,46,0],tea:[13,16,33],start:[20,30],
  kettle:[18,10],sill:[34,10],elder:[46,10],
  shaft:[24,27],treads:[28,25,22,19,16,13,11],hornTreads:[3,6,9],
} as const;
export function isAuthoredTea(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TEA_ROOM&&r.x===-22&&r.y===-24&&r.w===2&&r.h===2&&r.footprint?.join('/')===TEA_MASK.join('/');
}
