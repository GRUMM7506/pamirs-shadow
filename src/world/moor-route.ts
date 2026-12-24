import type {RoomDef} from './room';

export const TUGAI_MOOR_ROOM='t_moor';
export const TUGAI_MOOR_MASK=['11','10','11'] as const;
export const TUGAI_MOOR_GATE='ab:double';
export const MOOR_FARE_GATE='moor:fare';
export const TUGAI_MOOR_LAYOUT={
  cotton:[0,23,27],east:[59,40,44],fare:[0,19,21],fareEast:[59,36,38],fareControl:[2,21],fareCost:6,
  start:[55,44],control:[41,38],launch:[40,42,39],
  rope:{start:[38,40,39],end:[27,29,39],anchor:[35,35]},
  carriage:{start:[38,40,39],end:[27,29,39],anchor:[35,35]},
  pile:[26,29,42],ribbon:[27,41],blueRibbon:[25,41],boat:[14,23,45],boatMoor:[23,45],
  water:[[11,45,25,45],[30,45,41,45]],recovery:[[24,25,44],[30,31,44]],
  eastStep:[43,45,42],eastBank:[42,58,45],westBank:[1,10,45],
  farePorch:[51,58,39],fareShaft:{span:[51,54],treads:[39,42,45]},
  cottonShaft:{span:[3,4],treads:[22,25,28]},
  upper:{span:[5,10],treads:[11,12,15,18,21,24,27,30,33,36,39,42],lookout:[46,7]},
  rim:[13,16,0],
} as const;
export function isAuthoredTugaiMoor(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_MOOR_ROOM&&r.x===3&&r.y===16&&r.w===2&&r.h===3&&r.footprint?.join('/')===TUGAI_MOOR_MASK.join('/');
}
