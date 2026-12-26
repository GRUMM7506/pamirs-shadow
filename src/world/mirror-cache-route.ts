import type {RoomDef} from './room';
export const RIM_MIRROR_CACHE_ROOM='rim_mirror_cache';
export const RIM_MIRROR_CACHE_MASK=['10','11'] as const;
export const RIM_MIRROR_CACHE_GATE='all:boss:nahang,ab:swim,ab:double';
export const RIM_MIRROR_CACHE_RECEIPT='design:rim_mirror_cache';
export const RIM_MIRROR_CACHE_LAYOUT={
 road:[0,6,10],east:[59,23,27],start:[57,27],control:[45,27],claim:[20,26],
 eastBank:[42,52,28],water:[25,28,41,32],approach:[38,23,41,27],sill:[33,23,37,27],
 airPocket:[28,23,32,27],keel:[28,32,28],bank:[17,27,27],
 surface:[38,28,4,1],surfaceFlow:1.2,deep:[28,29,14,3],deepFlow:-1.2,period:220,
 floatHome:[40.5,27.85],floatDive:[36.5,29.2],floatAnchor:[39,23],dryGallery:[17,52,21],
 eastShaft:[53,56],eastTreads:[21,24,27],westShaft:[13,16],westTreads:[12,15,18,21,24,26],
 vista:[9,10],roadCollar:[1,5,11],
} as const;
export function isAuthoredRimMirrorCache(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_MIRROR_CACHE_ROOM&&r.x===-19&&r.y===-26&&r.w===2&&r.h===2&&r.footprint?.join('/')===RIM_MIRROR_CACHE_MASK.join('/');
}
