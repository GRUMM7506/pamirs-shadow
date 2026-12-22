import {TILE} from '../config';
import type {SaveData} from '../game/save';
import type {RoomDef} from './room';

export const ASHT_SALT_ROOM='a_salt';
export const ASHT_SALT_MASK=['001','111','111'] as const;
export const ASHT_SALT_LAMB='lamb:salt';
export const ASHT_SALT_PURSE='coins:a_salt:53,7';
export const ASHT_SALT_VESSEL='vessel:a_salt:15,15';
export const ASHT_SALT_LAYOUT={
  camp:[89,23,27],wool:[73,76,0],closet:[13,16,50],start:[83,27],
  valve:[72,27],pin:[39,41],water:[29,31,61,42],air:[45,33,49,35],keel:46,
  sheep:[17,30],lamb:[11,30],wolf:[24,45],note:[66,27],
  blind:[8,43,14,45],purse:[10,45],vessel:[17,45],
} as const;
export function isAuthoredAshtSalt(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===ASHT_SALT_ROOM&&r.x===-28&&r.y===-12&&r.w===3&&r.h===3&&r.footprint?.join('/')===ASHT_SALT_MASK.join('/');
}
export function ashtSaltCacheEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=ASHT_SALT_LAYOUT.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
export function ashtSaltCheckpoint(save:Pick<SaveData,'visited'|'collected'|'flags'>):string{
  return save.visited.includes(ASHT_SALT_ROOM)||[ASHT_SALT_PURSE,ASHT_SALT_VESSEL].some(k=>save.collected.includes(k))||
    (save.flags[ASHT_SALT_LAMB]??0)>0?ASHT_SALT_ROOM:'a_camp';
}
