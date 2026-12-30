import type {RoomDef} from './room';

export const PAMIR_TRACK03_ROOM='p_track_03';
export const PAMIR_TRACK03_MASK=['11111','11001'] as const;
export const PAMIR_TRACK03_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK03_LAYOUT={
  prior:[73,76,0],bottom:[43,46,33],start:[47,29],
  priorSteps:[[77,80,7],[73,80,4],[73,76,3]],
  lowerShaft:{span:[40,49],treads:[15,18,21,24,27,30,32]},
  control:[67,14],leftWall:[64,2,10],rightWall:[70,8,11],ceiling:[65,69,3],
  ice:[74,77,8],launch:[70,77,8],gap:[78,86,8],finish:[87,94,8],net:[65,94,15],
  glove:[91,7],future:[133,136,33],vista:[139,10],
} as const;
export function isAuthoredPamirTrack03(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK03_ROOM&&r.x===31&&r.y===-16&&r.w===5&&r.h===2&&r.footprint?.join('/')===PAMIR_TRACK03_MASK.join('/');
}
