import type {RoomDef} from './room';

export const FAULT_RIM={x:33,y:15} as const;
export const FAULT_RIM_SURVEY_TICKS=8;
export const isAuthoredTrailFault=(room:RoomDef):boolean =>
  room.id==='k_trail_fault'&&room.x===-27&&room.y===12&&room.footprint?.join('/')==='110/011/010';
