import {TILE} from '../config';
import type {RoomDef} from './room';

export const UNDER_HALL_ROOM='x_hall';
export const UNDER_HALL_LEGACY_MASK=['1111','1001'] as const;
export const UNDER_HALL_MASK=['1111','1000'] as const;
export const UNDER_HALL_PURSE='coins:x_hall:31,7';
export const UNDER_HALL_CACHE_SKIN={x:10,top:20,bottom:22} as const;
export const UNDER_HALL_LAYOUT={
  drop:[0,6,10],stage:[119,6,10],frame:[13,16,33],start:[20,10],save:[20,10],
  note:[8,10],echo:[60,8],blind:[5,20,10,22],purse:[8,22],
} as const;
export function isAuthoredUnderHall(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=r.footprint?.join('/');
  return r.id==='x_hall'&&r.zone==='under'&&r.x===-10&&r.y===20&&r.w===4&&r.h===2&&
    (mask===UNDER_HALL_MASK.join('/')||mask===UNDER_HALL_LEGACY_MASK.join('/'));
}
export function underHallCacheEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=UNDER_HALL_LAYOUT.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}

/** Only the authored Expedition veil conversion, not an archived room with the same ID. */
export function underHallCacheSkin(room:RoomDef):boolean{
  if(!isAuthoredUnderHall(room))return false;
  const {x,top,bottom}=UNDER_HALL_CACHE_SKIN;
  for(let y=top;y<=bottom;y++)
    if(room.rows[y]?.[x]!=='%'||room.rows[y]?.[x-1]!=='?'||room.rows[y]?.[x+1]!=='.')return false;
  return room.rows[top-1]?.[x]==='#'&&room.rows[bottom+1]?.[x]==='#';
}

/** The old pocket has no independent SecretZone/key. Only its actual
 * collected purse or an exact persisted break is evidence of access. */
export function underHallCacheOpeningKnown(collected:readonly string[]):boolean{
  const {x,top,bottom}=UNDER_HALL_CACHE_SKIN;
  return collected.includes(UNDER_HALL_PURSE)||Array.from({length:bottom-top+1},(_,i)=>`wall:${UNDER_HALL_ROOM}:${x},${top+i}`)
    .some(key=>collected.includes(key));
}
