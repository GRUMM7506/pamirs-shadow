import type {RoomDef} from './room';

export const LENS_ROOM='p_lens';
export const LENS_MASK=['11','01','01','01','11','01'] as const;
export const LENS_GATE='design:lens';
export const LENS_LAYOUT={
  whistle:{whistle:[0,23,27],lens:[59,6,10]},
  star:{star:[43,46,17],lens:[43,46,101]},
  start:[53,10],
  control:[49,41],
  signal:[51,10],
  shutter:[50,94],
  cabin:{x:34,y:95,w:8,dy:-81,period:680},
  cabinTop:[34,41,11],cabinCatch:96,
  frame:{span:[46,50],boards:[[46,50,11],[46,48,32],[46,48,53],[46,48,74]],catch:95},
  starTreads:[[43,46,95],[43,46,97],[43,46,99]],
} as const;

export function isAuthoredLens(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===LENS_ROOM&&room.x===15&&room.y===-17&&room.w===2&&room.h===6&&
    room.footprint?.join('/')===LENS_MASK.join('/');
}
