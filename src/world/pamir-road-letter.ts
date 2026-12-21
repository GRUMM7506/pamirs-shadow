import {TILE} from '../config';
import type {RoomDef} from './room';

export const PAMIR_ROAD_ROOM='p_road';
export const PAMIR_ROAD_TRUCK={x:54,y:26} as const;
export const MADINA_LETTER='let_alpinist';
export const MADINA_LETTER_TALK='q_let_alpinist';
export const MADINA_LETTER_REPORTED='talk:'+MADINA_LETTER_TALK;
export const PAMIR_ROAD_CACHE={
  zone:{x:46,y:29,w:10,h:3,key:'secret:p_road:1,13'},
  letter:{x:49,y:31,id:MADINA_LETTER},
  interior:[45,29,56,32],
} as const;

export function isAuthoredPamirRoad(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id===PAMIR_ROAD_ROOM&&room.x===6&&room.y===3&&room.w===2&&room.h===2&&
    room.footprint?.join('/')==='01/11';
}

export function pamirRoadCacheEntered(player:{cx:number;cy:number}):boolean {
  const [l,t,r,b]=PAMIR_ROAD_CACHE.interior;
  return player.cx>=l*TILE&&player.cx<r*TILE&&player.cy>=t*TILE&&player.cy<b*TILE;
}

export function madinaLetterResolved(flags:Record<string,number>):boolean {
  return (flags['qi:'+MADINA_LETTER]??0)>0||(flags[MADINA_LETTER_REPORTED]??0)>0;
}
