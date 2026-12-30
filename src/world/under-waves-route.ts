import type {RoomDef} from './room';

export const UNDER_WAVES_ROOM='x_waves';
export const UNDER_WAVES_MASK=['11','01'] as const;
export const UNDER_WAVES_GATE='ab:double';
export const UNDER_WAVES_LAYOUT={
  retake:[103,106,50],waves:[43,46,0],cut:[0,6,10],start:[40,10],
  clapper:[36,30],arena:[35,58,31],combat:[38,56,31],leftRetreat:35,
  entry:{span:[43,46],treads:[3,7,11]},
  stairs:{span:[31,34],treads:[11,14,17,20,23,26,29,31]},
  spawn:[41,47,54],
} as const;

export function isAuthoredUnderWaves(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===UNDER_WAVES_ROOM&&r.x===-4&&r.y===25&&r.w===2&&r.h===2&&
    r.footprint?.join('/')===UNDER_WAVES_MASK.join('/');
}
