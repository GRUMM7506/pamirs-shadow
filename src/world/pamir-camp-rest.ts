import type {RoomDef} from './room';

export const CAMP_REST={
  samovar:{x:18,y:37},
  madina:{x:23,y:37},
  bolo:{x:26,y:37},
  cloth:{x:20,y:34,w:7},
} as const;

export function isAuthoredRestCamp(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id==='p_camp'&&room.x===10&&room.y===-8&&room.w===2&&room.h===3&&room.footprint?.join('/')==='10/11/10';
}
