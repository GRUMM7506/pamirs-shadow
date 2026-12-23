import {TILE} from '../config';
import type {RoomDef} from './room';

export const ASHT_FOLD_ROOM='a_fold';
export const ASHT_FOLD_MASK=['1111','0001'] as const;
export const ASHT_FOLD_HEART='heart:a_fold:3,14';
export const ASHT_FOLD_LAMB='lamb:fold';
export const ASHT_FOLD_LAYOUT={
  orchard:[119,6,10],wool:[13,16,16],start:[112,10],
  woolCollar:{start:[15,13],cap:[14,17,11],deck:[14,17,14],jambs:[[13,12,1,3],[14,12,1,3],[17,12,1,3]]},
  boss:[62,14],wake:89,retreat:[93,4,14],vaultGate:[30,4,14],lane:[31,92,15],
  tea:[78,14],lamb:[24,11],heart:[10,14],blind:[7,12,13,14],
} as const;
export function isAuthoredAshtFold(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===ASHT_FOLD_ROOM&&r.x===-26&&r.y===-14&&r.w===4&&r.h===2&&r.footprint?.join('/')===ASHT_FOLD_MASK.join('/');
}
export function ashtFoldKhurshedWon(s:{flags:Record<string,number>;bosses:readonly string[]}):boolean{
  return (s.flags['boss:khurshed']??0)>0||s.bosses.includes('khurshed');
}
export function ashtFoldHeartEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=ASHT_FOLD_LAYOUT.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
