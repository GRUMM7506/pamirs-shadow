import type {RoomDef} from './room';

export const PAMIR_TRACK04_ROOM='p_track_04';
export const PAMIR_TRACK04_MASK=['11','01','01','01'] as const;
export const PAMIR_TRACK04_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK04_LAYOUT={
  prior:[133,136,33],roof:[13,16,0],start:[20,11],
  priorShaft:{span:[130,138],treads:[11,14,17,20,23,26,29,32]},priorRecovery:[[95,99,11],[95,99,13]],
  roofSteps:[[13,16,3],[13,19,6],[13,19,9]],
  shaft:{span:[31,34],treads:[12,15,18,21,24,27,30,33,36,39,42,45,48,51,54,57,60]},
  control:[40,54],launch:[35,45,55],ceiling:[35,45,49],
  ledge:[51,57,49],finish:[54,48],secondNet:[47,50,52],catch:[31,58,62],
  recovery:[[47,50,59],[47,49,57]],future:[30,57,61],vista:[46,9],
} as const;
export function isAuthoredPamirTrack04(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK04_ROOM&&r.x===35&&r.y===-14&&r.w===2&&r.h===4&&r.footprint?.join('/')===PAMIR_TRACK04_MASK.join('/');
}
