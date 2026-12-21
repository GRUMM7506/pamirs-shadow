import {TILE} from '../config';
import type {RoomDef} from './room';

export const TUGAI_POPLARS_ROOM='t_poplars';
export const TUGAI_POPLARS_MASK=['0111','1100','0111'] as const;
export const TUGAI_POPLARS_LAYOUT={
  reeds:[73,76,0],den:[0,23,27],swamp:[119,6,10],oxbow:[43,46,50],
  start:[75,4],hopper:[51,25],mud:[44,53,31],lookout:[85,10],blind:[14,24,23,27],
} as const;
export const TUGAI_POPLAR_PURSES=[
  {key:'coins:t_poplars:41,5',x:18,y:27,amount:5},
  {key:'coins:t_poplars:51,7',x:16,y:27,amount:5},
] as const;

export function isAuthoredTugaiPoplars(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_POPLARS_ROOM&&r.x===10&&r.y===9&&r.w===4&&r.h===3&&
    r.footprint?.join('/')===TUGAI_POPLARS_MASK.join('/');
}
export function poplarCacheEntered(player:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=TUGAI_POPLARS_LAYOUT.blind;
  return player.cx>l*TILE&&player.cx<(r-1)*TILE&&player.cy>=t*TILE&&player.cy<(b+1)*TILE;
}
