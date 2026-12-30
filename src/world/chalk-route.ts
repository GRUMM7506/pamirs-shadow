import type {RoomDef} from './room';

export const CHALK_ROOM='x_chalk';
export const CHALK_MASK=['111','001'] as const;
export const CHALK_GATE='ab:double';
export const CHALK_LAYOUT={
  frame:[89,23,27],chalk:[0,6,10],start:[8,10],
  observer:[67,28],noisy:[69,28],silent:[81,28],contour:[84,28],
  retake:[89,6,10],cut:[73,76,33],
  shaft:{span:[64,67],treads:[15,19,23,26,29]},gap:[72,76,32],
} as const;

export function isAuthoredChalk(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===CHALK_ROOM&&r.x===-9&&r.y===23&&r.w===3&&r.h===2&&r.footprint?.join('/')===CHALK_MASK.join('/');
}
