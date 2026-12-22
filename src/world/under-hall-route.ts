import {TILE} from '../config';
import type {RoomDef} from './room';

export const UNDER_HALL_ROOM='x_hall';
export const UNDER_HALL_MASK=['1111','1001'] as const;
export const UNDER_HALL_PURSE='coins:x_hall:31,7';
export const UNDER_HALL_LAYOUT={
  drop:[0,6,10],stage:[119,6,10],frame:[13,16,33],start:[20,10],save:[20,10],
  note:[8,10],echo:[60,8],blind:[5,20,10,22],purse:[8,22],
} as const;
export function isAuthoredUnderHall(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===UNDER_HALL_ROOM&&r.x===-10&&r.y===20&&r.w===4&&r.h===2&&r.footprint?.join('/')===UNDER_HALL_MASK.join('/');
}
export function underHallCacheEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=UNDER_HALL_LAYOUT.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
