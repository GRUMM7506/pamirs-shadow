import type {RoomDef} from './room';

export const SILL_ROOM='k_sill_01';
export const SILL_MASK=['1','1','1'] as const;
export const SILL_ARCH_GATE='all:ab:double,ab:dash';
export const SILL_GALLERY_GATE='all:ab:light,ab:double';
export const SILL_WATERMARK='fj_watermark';
export const SILL_PURSE='coins:k_sill_01:27,12';
export const SILL_LAYOUT={
  arch:{arch:[149,23,27],sill:[0,6,10],apron:[135,148,28]},
  gallery:{gallery:[13,16,50],sill:[13,16,0],treads:[2,5,8,11],galleryTreads:[43,46,49],galleryApron:[17,27,43]},
  start:[3,10],shaft:[5,8],treads:[11,14,17,20,23,26,29,32,34],
  station:[6,36],echoes:[[3,36],[6,36],[9,36]],floor:37,lip:[21,32],
  spikes:[12,20,41],gate:[24,26,31],cache:[27,31],
  ledger:[2,36],inscription:[28,31],
} as const;

export function isAuthoredSill(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id===SILL_ROOM&&room.x===-23&&room.y===18&&room.w===1&&room.h===3&&
    room.footprint?.join('/')===SILL_MASK.join('/');
}
