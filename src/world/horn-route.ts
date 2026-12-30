import type {RoomDef} from './room';

export const HORN_ROOM='a_horn';
export const HORN_MASK=['111','001','011','010','010'] as const;
export const HORN_CLOUD_GATE='all:ab:wall,design:west';
export const HORN_THREADS_GATE='design:west';
export const HORN_LAYOUT={
  cloud:{cloud:[149,6,10],horn:[0,6,10]},threads:{threads:[103,106,0],horn:[43,46,84]},
  start:[8,10],threadsStart:[50,80],threadsResume:[100,10],
  upperCall:[81,37],lowerCall:[53,44],lamb:[62,44],pen:[69,71,45],tea:[43,46,0],
  threadsRoofTreads:[3,6,9,11],
  upperSpine:{shaft:[73,76],treads:[11,14,17,20,23,26,29,32,35,38,41,43],floor:45},
  lowerSpine:{shaft:[43,46],treads:[45,48,51,54,57,60,63,66,69,72,75,78,81]},
} as const;
export function isAuthoredHorn(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===HORN_ROOM&&r.x===-23&&r.y===-22&&r.w===3&&r.h===5&&r.footprint?.join('/')===HORN_MASK.join('/');
}
