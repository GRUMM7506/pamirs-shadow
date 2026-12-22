import type {RoomDef} from './room';

export const SHARIF_ARCH_ROOM='k_sharif_arch';
export const SHARIF_ARCH_MASK=['11111','10001','10001'] as const;
export const SHARIF_ARCH_LAYOUT={
  resonance:[0,6,10],future:[[29,23,27],[120,23,27],[149,23,27]],
  start:[31,14],save:[31,14],note:[34,14],
  // Plank contact uses a half-open span. Its dark catch is dry stone.
  board:[11,18,11],catchFloor:14,steps:[[20,24,13],[25,37,15]],wall:38,
} as const;

export function isAuthoredSharifArch(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===SHARIF_ARCH_ROOM&&r.x===-28&&r.y===17&&r.w===5&&r.h===3&&
    r.footprint?.join('/')===SHARIF_ARCH_MASK.join('/');
}
