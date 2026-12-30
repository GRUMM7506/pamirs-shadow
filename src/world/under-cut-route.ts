import type {RoomDef} from './room';

export const UNDER_CUT_ROOM='x_cut';
export const UNDER_CUT_MASK=['11111','10000','11000'] as const;
export const UNDER_CUT_GATE='ab:double';
export const UNDER_CUT_LAYOUT={
  waves:[0,6,10],east:[149,6,10],chalk:[73,76,33],roof:[73,76,0],
  start:[135,10],stations:[[115,10],[90,10],[50,10]],choice:[20,10],cue:[45,46],
  entry:{span:[73,76],treads:[3,7,11]},
  lower:{span:[13,16],treads:[11,15,19,23,27,31,35,39,43,47]},
  recess:[101,103,13],
  lamp:[0,6,10],rim:[73,76,16],
} as const;

export function isAuthoredUnderCut(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===UNDER_CUT_ROOM&&r.x===-9&&r.y===25&&r.w===5&&r.h===3&&
    r.footprint?.join('/')===UNDER_CUT_MASK.join('/');
}
