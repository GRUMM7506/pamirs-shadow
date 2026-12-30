import type {RoomDef} from './room';
export const RIM_SHIFT_CACHE_ROOM='rim_shift_cache';
export const RIM_SHIFT_CACHE_MASK=['11','01'] as const;
export const RIM_SHIFT_CACHE_GATE='all:fann_echo_addressed,ab:light,ab:double';
export const RIM_SHIFT_CACHE_RECEIPT='design:rim_shift_cache';
export const RIM_SHIFT_CACHE_LAYOUT={
 road:[73,76,16],roof:[13,16,0],roadDrop:[76,79,13],roadShoulder:[77,79,16],
 control:[80,12],mark:[76.5,11.5],beam:[76,79,8],brace:[81,12],
 start:[19,10],roofTreads:[3,6,8],upper:[7,41,11],east:[42,53,13],
 shaft:[44,47],shaftTreads:[13,16,19,22,25,28],lower:[34,56,30],claim:[39,29],note:[51,12],
} as const;
export function isAuthoredRimShiftCache(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_SHIFT_CACHE_ROOM&&d.x===-24&&d.y===31&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_SHIFT_CACHE_MASK.join('/');
}
