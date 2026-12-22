import {TILE} from '../config';
import type {RoomDef} from './room';
import type {SaveData} from '../game/save';
export const ASHT_TRAIL_ROOM='a_trail';
export const ASHT_TRAIL_MASK=['110000','111111','100110'] as const;
export const ASHT_TRAIL_SECRET='secret:a_trail:23,9';
export const ASHT_TRAIL_LAMB='lamb:trail';
export const ASHT_TRAIL_LAYOUT={
  pier:[30,6,10],trail:[179,23,27],pasture:[0,23,27],
  start:[172,27],veil:[175,23,179,27],note:[168,27],
  lamb:[116,42],sheep:[[125,42],[134,42]],
} as const;
export function isAuthoredAshtTrail(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===ASHT_TRAIL_ROOM&&r.x===-19&&r.y===-11&&r.w===6&&r.h===3&&r.footprint?.join('/')===ASHT_TRAIL_MASK.join('/');
}
export function veilAshtTrailFace(rows:string[],face:readonly [number,number,number]):void{
  const [x,t,b]=face;
  for(let y=t;y<=b;y++)rows[y]=rows[y]!.slice(0,x)+'?'+rows[y]!.slice(x+1);
}
export function ashtTrailEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=ASHT_TRAIL_LAYOUT.veil;
  return p.cx>l*TILE&&p.cx<(r-.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}

export function ashtTrailCheckpoint(save:Pick<SaveData,'visited'|'collected'|'flags'>):string{
  return save.visited.includes(ASHT_TRAIL_ROOM)||save.collected.includes(ASHT_TRAIL_SECRET)||
    (save.flags[ASHT_TRAIL_LAMB]??0)>0?ASHT_TRAIL_ROOM:'l_pier';
}
