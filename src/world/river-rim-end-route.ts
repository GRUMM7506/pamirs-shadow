import type {RoomDef} from './room';
import {RIM_RIVER_ROAD_RECEIPT} from './river-rim-road-route';
export const RIM_RIVER_END_ROOM='rim_river_end';
export const RIM_RIVER_END_LEGACY_MASK=['111','101'] as const;
export const RIM_RIVER_END_MASK=['111','001'] as const;
export const RIM_RIVER_END_GATE=RIM_RIVER_ROAD_RECEIPT;
export const RIM_RIVER_END_RECEIPT='design:rim_river_payoff';
export const RIM_RIVER_END_LAYOUT={road:[43,46,0],bottom:[73,76,33],roadTreads:[3,6,9],bridge:[73,76,31],start:[78,32],entry:[65,87,33],samovar:[80,32],ferryman:[68,32],ladder:[84,87],ladderTreads:[11,14,17,20,23,26,29,32],terrace:[8,83,11],vista:[74,10],bankVista:[14,10],water:[32,13,58,15]} as const;
export function isAuthoredRimRiverEnd(d:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=d.footprint?.join('/');
  return d.id==='rim_river_end'&&d.zone==='tugai'&&d.x===2&&d.y===12&&d.w===3&&d.h===2&&
    (mask===RIM_RIVER_END_MASK.join('/')||mask===RIM_RIVER_END_LEGACY_MASK.join('/'));
}
