import type {RoomDef} from './room';
import {RIM_NEON_ROAD_RECEIPT} from './neon-rim-road-route';
export const RIM_NEON_END_ROOM='rim_neon_end';
export const RIM_NEON_END_MASK=['01','01','01','11'] as const;
export const RIM_NEON_END_GATE=RIM_NEON_ROAD_RECEIPT;
export const RIM_NEON_END_RECEIPT='design:rim_neon_payoff';
export const RIM_NEON_END_LAYOUT={road:[59,40,44],west:[0,57,61],start:[7,61],samovar:[48,10],host:[33,10],vista:[55,10],landing1Mark:[45,43],landing2Mark:[42,25],shaftA:[37,40],treadsA:[44,47,50,53,56,59],shaftB:[49,52],treadsB:[26,29,32,35,38,41],shaftC:[34,37],treadsC:[11,14,17,20,23]} as const;
export function isAuthoredRimNeonEnd(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{return d.id===RIM_NEON_END_ROOM&&d.x===16&&d.y===1&&d.w===2&&d.h===4&&d.footprint?.join('/')===RIM_NEON_END_MASK.join('/');}
