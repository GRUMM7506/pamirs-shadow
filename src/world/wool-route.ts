import type { RoomDef } from './room';

export const WOOL_ROOM='a_wool';
export const WOOL_MASK=['111','100'] as const;
export const WOOL_WEST_GATE='design:west';
export const WOOL_FOLD_GATE='a_water_flowing';

export const WOOL_LAYOUT={
  rock:{rock:[119,6,10],wool:[0,6,10],collar:[110,6,118,10],step:[109,12]},
  salt:{salt:[73,76,0],wool:[73,76,16],chimney:[3,6,9,12,15,18,21,24,27]},
  fold:{fold:[13,16,16],wool:[73,76,0]},
  start:[8,10],loom:[46,10],
  yarn:[[31,10],[61,10],[14,22]],stake:[10,22],gust:[52,5,68,10],
  lower:{shaft:[20,23],treads:[11,14,17,20],floor:23},
  forehall:{elbow:[78,81,11],turn:[73,82,14],saltTread:[73,76,14],foot:[77,83,16],foldTreads:[3,5,8]},
} as const;

export function isAuthoredWool(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===WOOL_ROOM&&r.x===-28&&r.y===-13&&r.w===3&&r.h===2&&r.footprint?.join('/')===WOOL_MASK.join('/');
}
