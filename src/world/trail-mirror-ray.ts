import type {RoomDef} from './room';

export const TRAIL_MIRROR={x:47,y:10} as const;
export const MIRROR_EMITTER={x:8,y:-9} as const;
/** Native clockwise detents: wet vault, single notch, paired dry notches. */
export const MIRROR_RECEIVERS=[
  {x:-41,y:-56}, {x:12,y:-70}, {x:63,y:-43},
] as const;
export const isAuthoredTrailMirror=(room:RoomDef):boolean =>
  room.id==='k_trail_mirror'&&room.x===-28&&room.y===15&&room.footprint?.join('/')==='111/001';
