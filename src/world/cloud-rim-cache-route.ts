import type {RoomDef} from './room';
export const RIM_CLOUD_CACHE_ROOM='rim_cloud_cache';
export const RIM_CLOUD_CACHE_MASK=['10','11'] as const;
export const RIM_CLOUD_CACHE_GATE='all:ab:double,boss:khurshed';
export const RIM_CLOUD_CACHE_RECEIPT='design:rim_cloud_cache';
export const RIM_CLOUD_CACHE_NOTE='find:rim_cloud_cache:belt_note';
export const RIM_CLOUD_CACHE_LAYOUT={
 road:[30,6,10],east:[59,23,27],control:[33,10],start:[56,27],launch:[48,49,28],lip:[45,49,23],
 target:[32,39,29],catch:[32,58,33],retry:[50,53,31],note:[7,10],belt:[36,28],
} as const;
export function isAuthoredRimCloudCache(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{return d.id===RIM_CLOUD_CACHE_ROOM&&d.x===-27&&d.y===-25&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_CLOUD_CACHE_MASK.join('/');}
export const RIM_CLOUD_CACHE_ART={
 ribbons:[[38,11,1],[47,11,-1]],faded:[35,4,-1],mats:[[35,29],[55,28],[20,24]],cache:[7,11],
} as const;
