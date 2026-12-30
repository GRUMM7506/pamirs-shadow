import {TILE} from '../config';
import type {RoomDef} from './room';
export const TUGAI_DEN_ROOM='t_den';
export const TUGAI_DEN_MASK=['111','001'] as const;
export const TUGAI_DEN_HEART='heart:t_den:3,14';
export const TUGAI_DEN_LAYOUT={
  grove:[89,6,10],start:[85,10],boar:[49,14],wake:68,retreat:[74,6,12],
  cacheGate:[31,6,14],heart:[15,14],blind:[12,11,19,14],
  lane:[32,73,15],roots:[[35,43,12],[55,67,12]],
} as const;

export function isAuthoredTugaiDen(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_DEN_ROOM&&r.x===7&&r.y===10&&r.w===3&&r.h===2&&
    r.footprint?.join('/')===TUGAI_DEN_MASK.join('/');
}
export function tugaiBoarWon(s:{flags:Record<string,number>;bosses:readonly string[]}):boolean{
  return (s.flags['boss:boar']??0)>0||s.bosses.includes('boar');
}
export function tugaiDenHeartEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=TUGAI_DEN_LAYOUT.blind;
  return p.cx>l*TILE&&p.cx<(r-.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
