import type {RoomDef} from './room';
import {RIM_SHIFT_ROAD_RECEIPT} from './shift-rim-road-route';
export const RIM_SHIFT_END_ROOM='rim_shift_end';
export const RIM_SHIFT_END_MASK=['1100','0111'] as const;
export const RIM_SHIFT_END_GATE=RIM_SHIFT_ROAD_RECEIPT;
export const RIM_SHIFT_END_RECEIPT='design:rim_shift_payoff';
export const RIM_SHIFT_END_PAYOFF=RIM_SHIFT_END_RECEIPT;
export const RIM_SHIFT_END_LAYOUT={
 road:[13,16,33],roof:[43,46,0],roadTread:[13,16,31],
 start:[49,10],shelter:[14,42,11],shelterRead:[24,10],shaft:[43,46],shaftTreads:[3,6,9,11,14,17,20,23,26,29],
 control:[54,30],boss:[75,30],arena:[60,88,31],stage:[47,98,31],upperTier:[60,88,28],ceiling:[60,88,24],
 claim:[94,30],safeWest:[47,57,31],safeEast:[91,98,31],
} as const;
export function isAuthoredRimShiftEnd(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_SHIFT_END_ROOM&&d.x===-27&&d.y===32&&d.w===4&&d.h===2&&d.footprint?.join('/')===RIM_SHIFT_END_MASK.join('/');
}
