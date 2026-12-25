import type {RoomDef} from './room';

export const PAMIR_ROPE_ROOM='p_rope';
export const PAMIR_ROPE_MASK=['11','10','10'] as const;
export const PAMIR_ROPE_GATE='all:ab:hook,boss:leopard,design:snow';
export const PAMIR_ROPE_LAYOUT={
  track10:[13,16,0],bottom:[13,16,50],roof:[13,16,0],track01:[13,16,50],
  start:[20,47],shaft:{span:[11,18],treads:[3,6,9,12,15,18,21,24,27,30,33,36,39,42,45,48]},
  steps:[[13,16,3],[12,17,6],[11,18,9],[12,18,12],[11,17,15],[13,18,18],[11,16,21],[12,18,24],[13,17,27],[11,18,30],[12,16,33],[13,18,36],[11,17,39],[12,18,42],[11,16,45],[13,18,48]],
  upperSteps:[[13,16,3],[13,19,6],[13,19,8]],
  oldLowerSteps:[[13,16,43],[13,16,46],[13,16,49]],
  lookout:[44,10],lowerSign:[21,47],middleRest:[8,29],
} as const;
export function isAuthoredPamirRope(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_ROPE_ROOM&&r.x===28&&r.y===-12&&r.w===2&&r.h===3&&r.footprint?.join('/')===PAMIR_ROPE_MASK.join('/');
}
