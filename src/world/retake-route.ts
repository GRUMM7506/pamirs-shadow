import type {RoomDef} from './room';

export const RETAKE_ROOM='x_retake';
export const RETAKE_MASK=['1111','1001','0001'] as const;
export const RETAKE_CHALK_GATE='ab:double';
export const RETAKE_STAGE_GATE='boss:tigran';
export const RETAKE_STAGE_NEED='flag:boss:tigran';
export const RETAKE_LAYOUT={
  chalk:[89,6,10],west:[0,23,27],stage:[103,106,33],roof:[103,106,0],
  curtain:[89,8,14],start:[98,10],trace:[56,10],view:[108,46],waves:[103,106,50],
  gap:[54,57,14],gapFloor:16,
  stageTreads:[15,18,21,24,27,30],
  entry:{span:[103,106],treads:[3,6,8,11]},
  westShaft:{span:[13,16],treads:[11,14,17,20,23,26,28]},
  rightShaft:{span:[103,106],treads:[11,14,17,20,23,26,29]},
  lowerShaft:{span:[94,97],treads:[29,32,35,38,41,44,47]},
} as const;

export function isAuthoredRetake(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===RETAKE_ROOM&&r.x===-6&&r.y===22&&r.w===4&&r.h===3&&r.footprint?.join('/')===RETAKE_MASK.join('/');
}
