import type {RoomDef} from './room';

export const ASHT_WHEEL_ROOM='a_wheel';
export const ASHT_WHEEL_MASK=['111'] as const;
export const ASHT_WHEEL_GATE='design:west';
export const ASHT_WHEEL_LAYOUT={
  shears:[103,106,50],roof:[13,16,0],bottom:[43,46,16],spur:[73,76,0],
  start:[23,11],control:[61,8],pressure:[61,8],launch:[58,63,9],
  bridge:{start:[64,67,9],end:[74,77,9],anchor:[71,13]},
  far:[78,86,9],pickup:[78,8],pole:[82,8],read:[82,8],returnPole:[82,8],
  catch:[64,77,15],recovery:[64,66,12],
  roofShaft:{span:[12,17],treads:[3,6,9,12]},
  floorShaft:{span:[43,46],treads:[12,14,16]},
  shearsShaft:{span:[100,111],mouth:[102,108,11],treads:[14,17,20,23,26,29,32,35,38,41,44,47,48]},
  shearsRack:[82,38,99,43],rackNote:[88,43],shearsSafe:[20,13],spurSafe:[82,10],
  spurShaft:{span:[73,76],treads:[3,6,9]},
} as const;
export function isAuthoredAshtWheel(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===ASHT_WHEEL_ROOM&&r.x===-29&&r.y===-18&&r.w===3&&r.h===1&&r.footprint?.join('/')===ASHT_WHEEL_MASK.join('/');
}
