import type {RoomDef} from './room';

export const UNDER_DROP_ROOM='x_drop';
export const UNDER_DROP_MASK=['111','011','011'] as const;
export const ROOTS_DROP_FACE=[133,136,50] as const;
export const UNDER_DROP_LAYOUT={
  roof:[43,46,0],hall:[89,23,27],frame:[73,76,50],start:[48,22],sign:[48,22],
  still:[64,26],pixel:[73,21],apron:[40,53,23],secondFloor:[58,78,27],
} as const;
export function isAuthoredUnderDrop(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===UNDER_DROP_ROOM&&r.x===-13&&r.y===19&&r.w===3&&r.h===3&&r.footprint?.join('/')===UNDER_DROP_MASK.join('/');
}
export function veilUnderDropFace(rows:string[],[l,r,y]:readonly [number,number,number]):void{
  rows[y]=rows[y]!.slice(0,l)+'?'.repeat(r-l+1)+rows[y]!.slice(r+1);
}
