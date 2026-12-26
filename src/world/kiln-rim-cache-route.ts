import type {RoomDef} from './room';

export const RIM_KILN_CACHE_ROOM='rim_kiln_cache';
export const RIM_KILN_CACHE_MASK=['10','11'] as const;
export const RIM_KILN_CACHE_GATE='all:boss:bronze,ab:light';
export const RIM_KILN_CACHE_RECEIPT='design:rim_kiln_cache';
export const RIM_KILN_CACHE_LAYOUT={
 road:[0,6,10],east:[59,23,27],start:[55,27],roadCollar:[1,5,11],
 control:[17,10],remove:[11,10],claim:[7,10],panels:[[10,7,8],[10,9,10]],
 // The actual east-facing surface, one pixel outside the moving slab.
 beamEdge:[11,7.5,9.5],
 upper:[5,19,11],shaft:[20,24],shaftTreads:[11,14,17,20,23],
 westBank:[15,30,25],middleBank:[31,40,27],eastBank:[41,58,28],
 crystal:[26,24],shelfNote:[29,24],
} as const;
export function isAuthoredRimKilnCache(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_KILN_CACHE_ROOM&&r.x===-38&&r.y===-13&&r.w===2&&r.h===2&&r.footprint?.join('/')===RIM_KILN_CACHE_MASK.join('/');
}
