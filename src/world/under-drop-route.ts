import type {RoomDef} from './room';

export const UNDER_DROP_ROOM='x_drop';
// Three entirely sealed cells retire; the upper-right solid roof stays, since open shaft air directly touches it.
export const UNDER_DROP_LEGACY_MASK=['111','011','011'] as const;
export const UNDER_DROP_MASK=['011','011','000'] as const;
export const ROOTS_DROP_FACE=[133,136,50] as const;
export const UNDER_DROP_LAYOUT={
  roof:[43,46,0],hall:[89,23,27],start:[48,22],sign:[48,22],
  still:[64,26],pixel:[73,21],apron:[40,53,23],secondFloor:[58,78,27],
} as const;
export function isAuthoredUnderDrop(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  const mask=r.footprint?.join('/');
  return r.id===UNDER_DROP_ROOM&&r.zone==='under'&&r.x===-13&&r.y===19&&r.w===3&&r.h===3&&
    (mask===UNDER_DROP_MASK.join('/')||mask===UNDER_DROP_LEGACY_MASK.join('/'));
}
export function veilUnderDropFace(rows:string[],[l,r,y]:readonly [number,number,number]):void{
  rows[y]=rows[y]!.slice(0,l)+'?'.repeat(r-l+1)+rows[y]!.slice(r+1);
}
