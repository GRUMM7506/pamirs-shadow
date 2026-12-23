import type {RoomDef} from './room';

export const SPOOR_ROOM='t_spoor';
export const SPOOR_MASK=['111','100','100'] as const;
export const SPOOR_GATE='ab:double';
export const SPOOR_LAYOUT={
  willow:{willow:[0,23,27],spoor:[89,6,10]},
  net:[0,6,10], waves:[0,40,44],
  start:[84,10], track:[43,10],
  bank:[[72,88,11],[52,71,13],[16,51,11]],
  shaft:{span:[24,27],treads:[11,14,17,20,23,26,28,31,34,37,40,43],floor:46},
  plug:[12,26,12,27], sketch:[8,27],
  westRefuge:[8,11,43], boar:[18,45], boarLane:[9,23,46],
  shallows:[5,45,7,45],
} as const;

export function isAuthoredSpoor(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===SPOOR_ROOM&&r.x===11&&r.y===16&&r.w===3&&r.h===3&&r.footprint?.join('/')===SPOOR_MASK.join('/');
}
