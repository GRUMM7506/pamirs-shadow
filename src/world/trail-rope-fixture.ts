import type {RoomDef} from './room';

export const TRAIL_ROPE={x:39,y:24} as const;
export const ROPE_CLEAT={x:43.15,y:18} as const;
export const isAuthoredTrailRope=(room:RoomDef):boolean =>
  room.id==='k_trail_rope'&&room.x===-25&&room.y===14&&room.footprint?.join('/')==='10/11/10';
