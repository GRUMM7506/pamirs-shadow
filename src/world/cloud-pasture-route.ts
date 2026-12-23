import type {RoomDef} from './room';

export const CLOUD_PASTURE_ROOM='a_cloud';
export const CLOUD_PASTURE_MASK=['00011','11111','10001'] as const;
export const CLOUD_PASTURE_GATE='all:ab:wall,design:west';
export const CLOUD_PASTURE_LAYOUT={
  shears:[119,6,10],cloud:[0,23,27],start:[8,27],
  gustLaunch:[30,34,28],gap:[35,37,28],catch:[32,40,33],toe:[32,34,31],farToe:[38,40,31],far:[38,51,28],
  lookout:[115,10],horn:[149,6,10],rim:[103,106,0],
  lips:[[32,34,28],[38,40,28]],middle:[[52,76,26],[77,95,28]],
  lookoutSpine:{shaft:[96,99],treads:[11,13,16,19,22,25],floor:28},
} as const;
export function isAuthoredCloudPasture(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===CLOUD_PASTURE_ROOM&&r.x===-28&&r.y===-22&&r.w===5&&r.h===3&&r.footprint?.join('/')===CLOUD_PASTURE_MASK.join('/');
}
