import type {RoomDef} from './room';

export const FANN_BOLT_ROOM='k_fann_bolt';
export const FANN_BOLT_LEVER={x:55,y:13} as const;

export function isAuthoredFannBolt(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id===FANN_BOLT_ROOM&&room.x===-17&&room.y===19&&room.w===4&&room.h===4&&
    room.footprint?.join('/')==='0111/1101/0001/0001';
}
