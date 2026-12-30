import {TILE} from '../config';
import {FANN_ECHO_FLAG} from './fann-echo';
import type {RoomDef} from './room';

export const GLOW_CACHE={x:114,y:25,amount:5,key:'coins:k_glow:24,8',cover:[108,19,118,26]} as const;

export function glowCacheEntered(hero:Readonly<{cx:number;cy:number}>):boolean {
  const [l,t,r,b]=GLOW_CACHE.cover;
  return hero.cx>=l*TILE&&hero.cx<r*TILE&&hero.cy>=t*TILE&&hero.cy<b*TILE;
}
export const GLOW_FRESCO={x:57,y:10,id:'caves_glow'} as const;
/** Avoid the older raw Echo gate's intentional Dark-victory bypass at the west approach. */
export const GLOW_ECHO_ONLY=`all:${FANN_ECHO_FLAG}` as const;
export const GLOW_LEGACY_MASK=['11111','10010','10010'] as const;
export const GLOW_MASK=['11111','10010','10000'] as const;
export const isAuthoredGlow=(room:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean => {
  const mask=room.footprint?.join('/');
  return room.id==='k_glow'&&room.zone==='caves'&&room.x===-8&&room.y===14&&room.w===5&&room.h===3&&
    (mask===GLOW_MASK.join('/')||mask===GLOW_LEGACY_MASK.join('/'));
};
