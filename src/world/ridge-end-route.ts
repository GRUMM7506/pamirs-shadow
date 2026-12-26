import type {RoomDef} from './room';
import {RIM_RIDGE_APPROACH} from './ridge-route';
export const RIM_RIDGE_END_ROOM='rim_ridge_end';
export const RIM_RIDGE_END_MASK=['111','101'] as const;
export const RIM_RIDGE_END_GATE=RIM_RIDGE_APPROACH;
export const RIM_RIDGE_PAYOFF='design:rim_ridge_payoff';
export const RIM_RIDGE_END_LAYOUT={
 road:[73,76,0],bottom:[73,76,33],roadTreads:[3,5],
 start:[77,29],control:[68,10],boss:[55,10],arena:[38,62,11],stage:[36,72,11],
 crack:[44,46,11],shelf:[39,42,8],claim:[61,10],
 gap:[32,35,11],catch:[29,72,16],retry:[33,35,14],
 shaft:[73,76],shaftTreads:[12,15,18,21,24,27,30,32],
 shelter:[22,29],shelterShaft:[26,28],shelterTreads:[11,13,16,19,22,25,28],
} as const;
export function isAuthoredRimRidgeEnd(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_RIDGE_END_ROOM&&r.x===5&&r.y===-27&&r.w===3&&r.h===2&&r.footprint?.join('/')===RIM_RIDGE_END_MASK.join('/');
}
