import type {RoomDef} from './room';

export const UNDER_STAGE_ROOM='x_stage';
export const UNDER_STAGE_MASK=['1111','0001'] as const;
export const UNDER_STAGE_LAYOUT={
  hall:[0,6,10],retake:[103,106,33],start:[8,10],boss:[58,14],
  wake:34,retreat:[29,4,14],lane:[30,88,15],
} as const;
export function isAuthoredUnderStage(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===UNDER_STAGE_ROOM&&r.x===-6&&r.y===20&&r.w===4&&r.h===2&&r.footprint?.join('/')===UNDER_STAGE_MASK.join('/');
}
