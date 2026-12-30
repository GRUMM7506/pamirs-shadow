import type {RoomDef} from './room';

export const TUGAI_COTTON_ROOM='t_cotton';
export const TUGAI_COTTON_MASK=['11','10','11'] as const;
export const TUGAI_COTTON_GATE='ab:double';
export const TUGAI_COTTON_LAYOUT={
  net:[0,40,44],east:[59,6,10],moor:[0,23,27],fare:[0,19,21],
  start:[53,10],control:[49,10],origin:[44,10],rollTurn:[6,21],
  catch:[46,42],shelf:[39,39],retry:[39,39],anchor:[39,36],water:[52,45,56,45],
  run:[
    [39,58,11],[31,38,13],[23,30,15],[15,22,17],[9,14,19],[5,8,22],
    [9,13,25],[14,18,28],[19,23,31],[24,26,34],[27,29,37],[30,35,39],
    [36,42,40],[43,49,43],[50,51,44],
  ],
  netRigging:{
    eastBank:[23,30,45],westBank:[1,8,45],
    east:[23,27],west:[3,8],treads:[45,48,51,54,57],floor:60,base:[3,27,60],
  },
} as const;
export function isAuthoredTugaiCotton(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_COTTON_ROOM&&r.x===5&&r.y===17&&r.w===2&&r.h===3&&r.footprint?.join('/')===TUGAI_COTTON_MASK.join('/');
}
