import type {RoomDef} from './room';
export const RIM_NEON_CACHE_ROOM='rim_neon_cache';
export const RIM_NEON_CACHE_MASK=['11','10'] as const;
export const RIM_NEON_CACHE_GATE='rim_neon_cache:shutter';
export const RIM_NEON_CACHE_RECEIPT='design:rim_neon_cache';
export const RIM_NEON_CACHE_PLATE='find:rim_neon_cache:sign_plate';
export const RIM_NEON_CACHE_LAYOUT={
 road:[29,6,10],west:[0,23,27],control:[24,10],reflection:[22,8],stance:[23,25,11],high:[25,27,7],
 start:[4,27],lower:[1,26,28],shaft:[22,26],treads:[11,13,16,19,22,25],gallery:[5,57,11],claim:[48,10],leftWindow:[10,10],bench:[43,10],
} as const;
export function isAuthoredRimNeonCache(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_NEON_CACHE_ROOM&&d.x===15&&d.y===1&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_NEON_CACHE_MASK.join('/');
}
