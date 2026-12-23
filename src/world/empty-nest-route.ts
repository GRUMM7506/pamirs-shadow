import type {RoomDef} from './room';

export const EMPTY_NEST_ROOM='t_nest';
export const EMPTY_NEST_MASK=['100','111','001'] as const;
export const EMPTY_NEST_GATE='ab:double';
export const EMPTY_NEST_LAYOUT={
  split:{split:[0,23,27],nest:[89,23,27]},
  willow:{willow:[89,6,10],nest:[0,6,10]},
  start:[84,27],
  twigs:[67,24],
  perch:[21,10],
  lowerFallTile:32,
  banks:[[77,88,28],[63,72,25],[49,62,22],[18,48,21],[12,27,11]],
  perchStairs:{span:[19,24],treads:[14,17,20]},
  lowerStairs:{span:[73,76],treads:[28,31,34,37,40,43]},
  boar:[66,45],
  boarLane:[63,84,46],
  lowerLookout:[82,42],
} as const;

export function isAuthoredEmptyNest(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===EMPTY_NEST_ROOM&&room.x===17&&room.y===15&&room.w===3&&room.h===3&&
    room.footprint?.join('/')===EMPTY_NEST_MASK.join('/');
}
