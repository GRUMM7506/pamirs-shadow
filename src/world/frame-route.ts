import type {RoomDef} from './room';

export const FRAME_ROOM='x_frame';
export const FRAME_MASK=['0111','0110','1111'] as const;
export const FRAME_GATE='ab:double';
export const FRAME_LAYOUT={
  hall:[13,16,33],frame:[73,76,0],start:[80,10],upper:[60,10],view:[60,46],signature:[62,46],
  chalk:[89,23,27],drop:[43,46,0],negative:[30,6,10],lamp:[43,46,50],
  hallTreads:[23,26,28,31],
  entry:{shaft:[73,76],treads:[3,7,11]},
  first:{shaft:[51,54],treads:[15,19,23,26,28]},
  gap:[64,68,32],lower:{shaft:[73,76],treads:[32,36,40,44,47]},
} as const;

export function isAuthoredFrame(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===FRAME_ROOM&&r.x===-12&&r.y===22&&r.w===4&&r.h===3&&r.footprint?.join('/')===FRAME_MASK.join('/');
}
