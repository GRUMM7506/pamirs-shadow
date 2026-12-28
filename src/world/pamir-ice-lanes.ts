import {TILE} from '../config';
import type {RoomDef} from './room';

export const PAMIR_ICE_ROOM='p_ice';
export const PAMIR_ICE_LEGACY_MASK=['01100','00111','11100','01100'] as const;
// The avalanche roof and lower foundations remain solid and opaque.
// Four wholly rocky cells are not playable atlas ownership.
export const PAMIR_ICE_MASK=['00000','00111','11100','00000'] as const;
export const ICE_WOLF_LANES=[
  {tx:51,ty:44,left:46,right:58},
  {tx:84,ty:29,left:80,right:94},
] as const;

export function isAuthoredPamirIce(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const shape=room.footprint?.join('/');
  return room.id===PAMIR_ICE_ROOM&&room.x===7&&room.y===0&&room.w===5&&room.h===4&&
    (shape===PAMIR_ICE_MASK.join('/')||shape===PAMIR_ICE_LEGACY_MASK.join('/'));
}

export function iceWolfLane(room:RoomDef,homeCx:number,homeBottom:number){
  if(!isAuthoredPamirIce(room))return undefined;
  return ICE_WOLF_LANES.find(({tx,ty})=>homeCx===(tx+.5)*TILE&&homeBottom===(ty+1)*TILE);
}
