import type {RoomDef} from './room';

export const LAKE_HORN_ROOM='l_horn';
export const LAKE_HORN_MASK=['001111','111000','100000'] as const;
export const LAKE_HORN_GATE='design:net';
export const LAKE_HORN_LAYOUT={
  beach:[13,16,0],hornBeach:[13,16,50],
  bird:[89,6,10],hornBird:[0,23,27],
  wheel:[0,23,27],hornWheel:[179,6,10],
  chime:[13,16,17],wheelResume:[4,27],start:[20,47],horn:[152,10],reflector:[158,10],
  beachLower:{shaft:[61,64],treads:[44,41,38,35,32,29,26]},
  beachUpper:{shaft:[73,76],treads:[23,20,17,14,11]},
  beachRoof:{shaft:[13,16],treads:[9,6,3]},
  lower:{shaft:[13,16],treads:[45,42,39,36,33,30,28]},
  upper:{shaft:[72,75],treads:[25,22,19,16,13,11]},
  gaps:[[112,114,14],[135,137,14]],wheelShoulder:[8,10,28],
} as const;

export function isAuthoredLakeHorn(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===LAKE_HORN_ROOM&&r.x===-12&&r.y===-21&&r.w===6&&r.h===3&&r.footprint?.join('/')===LAKE_HORN_MASK.join('/');
}
