import type {RoomDef} from './room';

export const UNDER_LAMP_ROOM='x_lamp';
export const UNDER_LAMP_MASK=['111','100','111'] as const;
export const UNDER_LAMP_GATE='ab:double';
export const UNDER_LAMP_LAYOUT={
  cut:[0,6,10],east:[89,6,10],frame:[43,46,50],roof:[43,46,0],
  start:[72,10],
  entry:{span:[43,46],treads:[3,7,11]},
  switchback:{
    span:[8,23],
    treads:[[8,23,11],[8,14,15],[17,23,19],[8,14,23],[17,23,27],[8,14,31],[17,23,35],[8,14,39]],
  },
  control:[34,40],brake:[55,40],deck:41,
  gap:[44,47,41],net:[44,47,44],catch:[44,47,47],
} as const;

export function isAuthoredUnderLamp(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===UNDER_LAMP_ROOM&&r.x===-12&&r.y===25&&r.w===3&&r.h===3&&
    r.footprint?.join('/')===UNDER_LAMP_MASK.join('/');
}
