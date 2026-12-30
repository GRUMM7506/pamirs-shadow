import {TILE} from '../config';
import type {RoomDef} from './room';
import type {SaveData} from '../game/save';
import {ashtTrailCheckpoint} from './asht-trail-route';

export const ASHT_PASTURE_ROOM='a_pasture';
export const ASHT_PASTURE_MASK=['1100','0111','0001'] as const;
export const ASHT_PASTURE_PURSE='coins:a_pasture:40,9';
export const ASHT_PASTURE_LAMB='lamb:pasture';
export const ASHT_PASTURE_LAYOUT={
  trail:[119,23,27],camp:[0,6,10],orchard:[43,46,0],start:[113,27],
  note:[59,27],ram:[86,30],lamb:[53,27],sheep:[[37,24],[42,30],[59,27],[68,27]],
  blind:[94,43,100,45],purse:[96,45],
} as const;
export function isAuthoredAshtPasture(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===ASHT_PASTURE_ROOM&&r.x===-23&&r.y===-11&&r.w===4&&r.h===3&&r.footprint?.join('/')===ASHT_PASTURE_MASK.join('/');
}
export function ashtPastureCacheEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=ASHT_PASTURE_LAYOUT.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}

export function ashtPastureCheckpoint(save:Pick<SaveData,'visited'|'collected'|'flags'>):string{
  return save.visited.includes(ASHT_PASTURE_ROOM)||save.collected.includes(ASHT_PASTURE_PURSE)||
    (save.flags[ASHT_PASTURE_LAMB]??0)>0?ASHT_PASTURE_ROOM:ashtTrailCheckpoint(save);
}
