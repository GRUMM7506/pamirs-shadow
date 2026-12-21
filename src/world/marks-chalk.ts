import type {RoomDef} from './room';

export const MARKS_CHALK={x:11,y:26,ticks:20} as const;
export const isAuthoredTrailMarks=(room:RoomDef):boolean =>
  room.id==='k_trail_marks'&&room.x===-24&&room.y===13&&room.footprint?.join('/')==='111/100';
