import type {RoomDef} from './room';

export const PAMIR_TRACK06_ROOM='p_track_06';
export const PAMIR_TRACK06_MASK=['111','001','001'] as const;
export const PAMIR_TRACK06_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK06_LAYOUT={
  prior:[43,46,50],roof:[13,16,0],start:[20,11],roofSteps:[[13,16,3],[13,19,6],[13,19,9]],
  control:[43,11],launch:[38,44,12],first:[48,7],second:[57,9],ledge:[61,69,11],read:[65,10],
  catch:[45,65,16],leftRecovery:[45,47,14],rightRecovery:[59,60,13],
  shaft:{span:[78,85],treads:[11,14,17,20,23,26,29,32,35,38,41,44,47]},
  future:[73,76,50],vista:[8,10],
} as const;
export function isAuthoredPamirTrack06(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK06_ROOM&&r.x===34&&r.y===-8&&r.w===3&&r.h===3&&r.footprint?.join('/')===PAMIR_TRACK06_MASK.join('/');
}
