import {TILE} from '../config';
import type {RoomDef} from './room';

export const TUGAI_SWAMP_ROOM='t_swamp';
export const TUGAI_SWAMP_MASK=['1111','0001','0011'] as const;
export const TUGAI_SWAMP_LAYOUT={
  camp:[43,46,0],grove:[0,6,10],fork:[119,6,10],whisper:[13,16,0],
  start:[45,4],trail:[99,10],shallows:[30,13,37,13],
  channel:[94,31,107,33],fish:[98,32],heart:[76,46],blind:[73,44,81,46],
} as const;
export const TUGAI_SWAMP_HEART='heart:t_swamp:16,15';
export const TUGAI_SWAMP_TREADS=[
  [43,46,2],[42,47,5],[41,48,8],
  [30,37,11],
  [103,111,11],[104,111,14],[104,111,17],[104,111,20],[104,111,23],[104,111,26],[105,111,29],
  [92,99,28],[108,117,34],[109,117,37],[104,114,40],[101,111,43],[94,105,46],
] as const;

export function isAuthoredTugaiSwamp(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_SWAMP_ROOM&&r.x===14&&r.y===9&&r.w===4&&r.h===3&&
    r.footprint?.join('/')===TUGAI_SWAMP_MASK.join('/');
}

export function swampHeartEntered(player:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=TUGAI_SWAMP_LAYOUT.blind;
  return player.cx>l*TILE&&player.cx<(r-.5)*TILE&&player.cy>=t*TILE&&player.cy<(b+1)*TILE;
}
