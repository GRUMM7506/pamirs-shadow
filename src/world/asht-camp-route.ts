import type {RoomDef} from './room';

export const ASHT_CAMP_ROOM='a_camp';
export const ASHT_CAMP_MASK=['11','10'] as const;
export const ASHT_CAMP_LAYOUT={
  pasture:[59,6,10],salt:[0,6,10],start:[40,10],save:[40,10],
  umed:[28,10],pen:[7,19,10],trough:[14,19],
} as const;
export function isAuthoredAshtCamp(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===ASHT_CAMP_ROOM&&r.x===-25&&r.y===-11&&r.w===2&&r.h===2&&r.footprint?.join('/')===ASHT_CAMP_MASK.join('/');
}
