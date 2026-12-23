import type {RoomDef} from './room';

export const SPLIT_ROOM='t_split';
export const SPLIT_MASK=['111','101'] as const;
export const SPLIT_GATE='ab:double';

export const SPLIT_LAYOUT={
  reed:{reed:[43,46,84],split:[73,76,0]},
  nest:{nest:[89,23,27],split:[0,23,27]},
  reedUpper:{x:67,y:58,w:4,dy:-47,period:475},
  reedLower:{x:47,y:81,w:4,dy:-19,period:330},
  start:[81,7],
  shoreMark:[64,22],
  shaft:{span:[73,76],treads:[3,6,8,11,14,17,20]},
  floor:[62,85,23],
  shallows:{left:66,right:72,row:22},
  boards:[[66,68,21],[71,73,21]],
} as const;

export function isAuthoredSplit(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===SPLIT_ROOM&&room.x===20&&room.y===15&&room.w===3&&room.h===2&&
    room.footprint?.join('/')===SPLIT_MASK.join('/');
}
