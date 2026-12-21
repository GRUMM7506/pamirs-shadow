import {TILE} from '../config';
import type {RoomDef} from './room';

export const POOL_HEART = {x:169,y:25} as const;

export const POOL_HEART_KEY = 'heart:k_pool:27,9';

export const isAuthoredPool = (room:RoomDef):boolean =>
  room.id==='k_pool' && room.x===-6 && room.y===11 && room.footprint?.join('/')==='111111/100001';

/** Cross the false bank face bodily before it can emit a rosy tell. */
export const poolHeartRevealed = (hero:Readonly<{cx:number;cy:number}>):boolean =>
  hero.cx>=168*TILE && hero.cx<172*TILE && hero.cy>=24*TILE && hero.cy<26*TILE;
