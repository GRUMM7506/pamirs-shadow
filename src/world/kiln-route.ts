import type { RoomDef } from './room';

export const KILN_ROOM='r_kiln';
export const KILN_GATE='ab:light';
export const KILN_MASK=['111','010'] as const;
export const KILN_LAYOUT={
  gauge:{gauge:[0,23,27],kiln:[89,6,10]},
  upperApproach:{collar:[1,9,23,27],throat:[10,25,27],perch:[11,13,28],returnTread:[14,15,28]},
  start:[84,10],gong:[73,10],cancel:[79,10],stamp:[69,10],
  arena:[24,64,11],refuge:[49,55,8],rim:[13,16,0],
  lower:{west:[36,39],east:[56,58],treads:[11,14,17,20],floor:23,staging:[45,22]},
} as const;

export function isAuthoredKiln(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===KILN_ROOM&&r.x===-36&&r.y===-10&&r.w===3&&r.h===2&&r.footprint?.join('/')===KILN_MASK.join('/');
}
