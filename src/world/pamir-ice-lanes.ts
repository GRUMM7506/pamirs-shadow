import {TILE} from '../config';
import type {RoomDef} from './room';

export const PAMIR_ICE_ROOM='p_ice';
export const PAMIR_ICE_MASK=['01100','00111','11100','01100'] as const;
export const ICE_WOLF_LANES=[
  {tx:51,ty:44,left:46,right:58},
  {tx:84,ty:29,left:80,right:94},
] as const;

export function iceWolfLane(room:RoomDef,homeCx:number,homeBottom:number){
  if(room.id!==PAMIR_ICE_ROOM||room.x!==7||room.y!==0||room.footprint?.join('/')!==PAMIR_ICE_MASK.join('/'))return undefined;
  return ICE_WOLF_LANES.find(({tx,ty})=>homeCx===(tx+.5)*TILE&&homeBottom===(ty+1)*TILE);
}
