import type {RoomDef} from './room';

export const SHEARS_ROOM='a_shears';
export const SHEARS_MASK=['1111','0001','0011'] as const;
export const SHEARS_GATE='all:ab:wall,design:west';
export const SHEARS_LAYOUT={
  satchel:[163,166,0],shears:[13,16,16],start:[20,13],station:[43,10],
  flock:[[52,10],[57,10],[63,10]],pen:[73,84,11],cloud:[119,6,10],wheel:[103,106,50],
  satchelApproach:{lower:[31,81,120,81],spine:[48,53],
    steps:[73,70,67,64,61,58,55,52,49,46,43,40,37,34,31,28,25,22,19,16,14,11],
    roofTreads:[9,7,4],upperTerraces:[[84,106,13],[107,133,14]],turn:[48,50,82]},
} as const;
export function isAuthoredShears(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===SHEARS_ROOM&&r.x===-32&&r.y===-21&&r.w===4&&r.h===3&&r.footprint?.join('/')===SHEARS_MASK.join('/');
}
