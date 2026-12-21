import type {RoomDef} from './room';

export const FANN_AIR_ROOM='k_fann_air';
export const FANN_AIR_EMITTER={x:104,y:26} as const;
export const isAuthoredFannAir=(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean=>
  room.id===FANN_AIR_ROOM&&room.x===-17&&room.y===23&&room.w===4&&room.h===2&&room.footprint?.join('/')==='1111/0001';
