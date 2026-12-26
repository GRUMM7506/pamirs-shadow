import type {RoomDef} from './room';
export const RIM_WIND_CACHE_ROOM='rim_wind_cache';
export const RIM_WIND_CACHE_MASK=['11','10'] as const;
export const RIM_WIND_CACHE_GATE='all:ab:hook,boss:leopard';
export const RIM_WIND_CACHE_RECEIPT='design:rim_wind_cache';
export const RIM_WIND_CACHE_LAYOUT={
 road:[43,46,0],bottom:[13,16,33],control:[53,10],ring:[49,4],ringRoof:[49,0],cove:[43,1,50,3],strap:[49,6],shelf:[43,46,5],roadTread:[43,44,3],
 start:[18,32],claim:[43,10],upper:[8,51,11],lower:[8,12,31],shaft:[13,16],shaftTreads:[11,13,16,19,22,25,28,31],shoulder:[17,20,33],lowerRead:[9,30],vista:[49,10],
} as const;
export function isAuthoredRimWindCache(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_WIND_CACHE_ROOM&&d.x===38&&d.y===-7&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_WIND_CACHE_MASK.join('/');
}
