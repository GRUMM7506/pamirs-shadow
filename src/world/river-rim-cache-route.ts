import type {RoomDef} from './room';
export const RIM_RIVER_CACHE_ROOM='rim_river_cache';
export const RIM_RIVER_CACHE_MASK=['10','11'] as const;
export const RIM_RIVER_CACHE_GATE='all:boss:boar,ab:swim';
export const RIM_RIVER_CACHE_RECEIPT='design:rim_river_cache';
export const RIM_RIVER_CACHE_BIRD='find:rim_river_cache:bark_bird';
export const RIM_RIVER_CACHE_LAYOUT={
 road:[0,6,10],east:[59,23,27],control:[9,10],root:[4,11,5,16],water:[1,13,7,19],current:[1,17,7,3],flow:-.35,air:[1,3,11],airShelf:[1,3,11],
 start:[54,27],claim:[7,10],vista:[5,10],upperTreads:[9,12,15,18,20],
} as const;
export function isAuthoredRimRiverCache(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{return d.id===RIM_RIVER_CACHE_ROOM&&d.x===1&&d.y===13&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_RIVER_CACHE_MASK.join('/');}
