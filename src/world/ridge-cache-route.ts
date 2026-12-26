import type {RoomDef} from './room';
export const RIM_RIDGE_CACHE_ROOM='rim_ridge_cache';
export const RIM_RIDGE_CACHE_MASK=['10','11'] as const;
export const RIM_RIDGE_CACHE_GATE='all:boss:dev,ab:wall';
export const RIM_RIDGE_CACHE_RECEIPT='design:rim_ridge_cache';
export const RIM_RIDGE_CACHE_LAYOUT={
 road:[30,6,10],east:[59,23,27],control:[38,14],grip:[35,7,11],start:[55,27],claim:[12,10],
 roadLip:[30,32,11],pocket:[33,34,15],eastBank:[41,58,28],middleBank:[31,40,26],westBank:[17,30,24],
 recovery:[33,34,15],shaft:[20,24],shaftTreads:[11,14,17,20,23],
} as const;
export function isAuthoredRimRidgeCache(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_RIDGE_CACHE_ROOM&&r.x===4&&r.y===-26&&r.w===2&&r.h===2&&r.footprint?.join('/')===RIM_RIDGE_CACHE_MASK.join('/');
}
