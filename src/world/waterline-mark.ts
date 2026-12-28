import {WATERLINE_ROCK_LAYOUT,WATERLINE_ROCK_MASK,WATERLINE_ROCK_ROOM} from './expedition-waterline-rock';
import {isAuthoredExpeditionPier} from './expedition-diver';
import type {RoomDef} from './room';

/** Две сухие точки по сторонам подводного свода и свая рядом с Ситорой. */
export const WATERLINE_LAYOUT={
  west:[43,26],east:[68,26],post:[110,10],
  /** Верх старой тёмной полосы в пикселях над полом берега. */
  rise:(WATERLINE_ROCK_LAYOUT.dryWest[2]-WATERLINE_ROCK_LAYOUT.oldLine[1])*16-1,
} as const;

export function isWaterlineRock(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>|undefined):boolean{
  return !!r&&r.id===WATERLINE_ROCK_ROOM&&r.x===-32&&r.y===-13&&r.w===4&&r.h===5&&
    r.footprint?.join('/')===WATERLINE_ROCK_MASK.join('/');
}
export const isWaterlinePier=(r:RoomDef|undefined):boolean=>!!r&&isAuthoredExpeditionPier(r);
