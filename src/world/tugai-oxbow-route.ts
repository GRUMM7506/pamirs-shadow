import {TILE} from '../config';
import type {RoomDef} from './room';
export const TUGAI_OXBOW_ROOM='t_oxbow';
export const TUGAI_OXBOW_MASK=['1000','1111','0001'] as const;
export const TUGAI_OXBOW_LAYOUT={
  grove:[13,16,0],heart:[119,23,27],willow:[103,106,50],start:[14,4],
  leftWater:[27,27,44,32],rightWater:[51,27,57,32],
  air:[45,27,50,29],vessel:[48,29],fish:[34,30],blind:[109,43,115,46],
  purse:[112,46],surveySign:[18,25],
} as const;
export const TUGAI_OXBOW_VESSEL='vessel:t_oxbow:2,10';
export const TUGAI_OXBOW_SECRET='secret:t_oxbow:37,13';
export const TUGAI_OXBOW_COINS='coins:t_oxbow:41,14';
export function isAuthoredTugaiOxbow(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_OXBOW_ROOM&&r.x===11&&r.y===12&&r.w===4&&r.h===3&&r.footprint?.join('/')===TUGAI_OXBOW_MASK.join('/');
}
export function oxbowCacheEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=TUGAI_OXBOW_LAYOUT.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
export function oxbowVesselEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=TUGAI_OXBOW_LAYOUT.air;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
