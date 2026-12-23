import type {RoomDef} from './room';

export const WILLOW_ROOM='t_willow';
export const WILLOW_MASK=['111','100','110'] as const;
export const WILLOW_GATE='ab:double';
export const WILLOW_LAYOUT={
  nest:{nest:[0,6,10],willow:[89,6,10]},
  oxbow:{oxbow:[103,106,50],willow:[13,16,0]},
  spoor:{spoor:[89,6,10],willow:[0,23,27]},
  start:[24,9],
  banks:[[63,88,11],[45,62,13],[27,44,11],[7,26,10]],
  roofTreads:[[13,16,3],[13,16,6],[13,16,8]],
  roots:{span:[19,22],treads:[10,13,16,19,22],floor:25},
  lowBank:[11,26,25],
  shallows:[23,24,25,24],
  oxbowBoard:[103,106,48],
} as const;

export function isAuthoredWillow(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id===WILLOW_ROOM&&room.x===14&&room.y===15&&room.w===3&&room.h===3&&
    room.footprint?.join('/')===WILLOW_MASK.join('/');
}
