import type {RoomDef} from './room';
export const RIM_COURT_CACHE_ROOM='rim_court_cache';
export const RIM_COURT_CACHE_MASK=['10','11'] as const;
export const RIM_COURT_CACHE_GATE='all:h_hatch,ab:hook';
export const RIM_COURT_CACHE_RECEIPT='design:rim_court_cache';
export const RIM_COURT_CACHE_LAYOUT={
 road:[0,6,10],east:[59,23,27],cove:[1,2,7,10],control:[9,10],ring:[5,5],ringRoof:[5,1],shelf:[1,3,7],rivet:[1,5],rivetBack:[0,5],crystal:[6,10],roadFloor:[1,9,11],
 start:[54,27],eastBank:[42,58,28],middleBank:[27,41,26],westBank:[8,26,24],shaft:[13,16],shaftTreads:[11,13,15,18,21],upper:[7,23,11],claim:[9,10],note:[20,10],
} as const;
export function isAuthoredRimCourtCache(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_COURT_CACHE_ROOM&&d.x===-9&&d.y===0&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_COURT_CACHE_MASK.join('/');
}
