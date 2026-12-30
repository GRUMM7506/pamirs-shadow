import type {RoomDef} from './room';
import {RIM_COURT_ROAD_RECEIPT} from './court-rim-road-route';
export const RIM_COURT_END_ROOM='rim_court_end';
export const RIM_COURT_END_MASK=['1110','0011'] as const;
export const RIM_COURT_END_GATE=RIM_COURT_ROAD_RECEIPT;
export const RIM_COURT_END_RECEIPT='design:rim_court_payoff';
export const RIM_COURT_END_LAYOUT={
 road:[43,46,0],bottom:[73,76,33],roadTop:[43,46,3],roadTreads:[[43,44,6],[43,44,9]],
 start:[78,32],entry:[65,87,33],shaft:[73,76],shaftTreads:[13,16,19,22,25,28,31],
 control:[87,27],launch:[77,87,28],ring:[91,23],ringRoof:[91,19],mirror:[91,21],source:[88,20],glyph:[105,22],
 ledge:[96,112,24],claim:[107,23],catch:[88,112,33],retry:[88,90,30],west:[8,38,11],upper:[39,86,13],vista:[15,10],garden:[55,12],
} as const;
export function isAuthoredRimCourtEnd(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_COURT_END_ROOM&&d.x===-8&&d.y===-1&&d.w===4&&d.h===2&&d.footprint?.join('/')===RIM_COURT_END_MASK.join('/');
}
