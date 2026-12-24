import type { RoomDef } from './room';

export const LAKE_DOOR_ROOM='l_door';
export const LAKE_DOOR_MASK=['10','11'] as const;
export const LAKE_DOOR_GATE='all:design:room,design:west';
export const LAKE_DOOR_LAYOUT={
  rock:[103,106,84],roof:[13,16,0],stairs:[0,6,10],east:[59,23,27],
  start:[23,27],handle:[12,27],cord:[26,27],reflection:[9,29],
  shutter:[40,18,23],pool:[4,28,10,30],bedroom:[46,23],hook:[12,10],
  rockShaft:{span:[102,111],mouth:[103,109,27],treads:[30,33,36,39,42,45,48,51,54,57,60,63,66,69,72,75,78,81,82]},
  shaft:{span:[10,20],treads:[3,6,9,12,15,18,21,24,25]},
  stairsCollar:[1,20,5,10],stairsLip:[18,20,8],stairsWet:[21,24,6,10],
} as const;
export function isAuthoredLakeDoor(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return d.id===LAKE_DOOR_ROOM&&d.x===-29&&d.y===-8&&d.w===2&&d.h===2&&d.footprint?.join('/')===LAKE_DOOR_MASK.join('/');
}
