import type {RoomDef} from './room';
export const RIM_COURT_ROAD_ROOM='rim_court_road';
export const RIM_COURT_ROAD_MASK=['11','11'] as const;
export const RIM_COURT_ROAD_GATE='all:ab:hook,h_hatch';
export const RIM_COURT_ROAD_RECEIPT='design:rim_court_approach';
export const RIM_COURT_ROAD_LAYOUT={
 watch:[13,16,0],bottom:[13,16,33],watchTreads:[3,6,9,11],start:[18,32],entry:[8,21,33],entryTreads:[31,28],
 control:[18,27],launch:[17,20,28],first:[23,23],firstRoof:[23,19],middle:[27,34,24],stop:[31,23],second:[27,17],secondRoof:[27,13],
 ledge:[19,24,18],read:[21,17],catch:[21,34,33],retryFirst:[[21,23,31],[21,23,29]],retrySecond:[[35,37,30],[35,37,27],[35,37,24]],
 service:[10,12],serviceTreads:[11,14,17,20,23,26,29,31],upper:[8,51,11],vista:[45,10],end:[43,46,0],cache:[0,6,10],
} as const;
export function isAuthoredRimCourtRoad(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_COURT_ROAD_ROOM&&d.x===-7&&d.y===1&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_COURT_ROAD_MASK.join('/');
}
