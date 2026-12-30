import {TILE} from '../config';
import type {RoomDef} from './room';

export const ASHT_ORCHARD_ROOM='a_orchard';
export const ASHT_ORCHARD_MASK=['111','010','110'] as const;
export const ASHT_ORCHARD_LAMB='lamb:orchard';
export const ASHT_ORCHARD_PURSES=[
  {key:'coins:a_orchard:35,7',x:9,y:47,blind:[7,45,12,47]},
  {key:'coins:a_orchard:53,7',x:10,y:12,blind:[8,9,14,12]},
] as const;
export type AshtOrchardPurse=(typeof ASHT_ORCHARD_PURSES)[number];
export const ASHT_ORCHARD_LAYOUT={
  pasture:[13,16,50],fold:[0,6,10],crown:[89,6,10],
  start:[18,45],note:[27,42],lamb:[35,42],sheep:[[29,42],[41,42],[77,10]],
  ram:[58,13],ramRefuge:[56,64,11],
} as const;
export function isAuthoredAshtOrchard(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===ASHT_ORCHARD_ROOM&&r.x===-22&&r.y===-14&&r.w===3&&r.h===3&&r.footprint?.join('/')===ASHT_ORCHARD_MASK.join('/');
}
export function ashtOrchardCacheEntered(p:{cx:number;cy:number},cache:AshtOrchardPurse):boolean{
  const [l,t,r,b]=cache.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
