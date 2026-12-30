import type {RoomDef} from './room';

export const PAMIR_TRACK08_ROOM='p_track_08';
export const PAMIR_TRACK08_MASK=['1000','1111'] as const;
export const PAMIR_TRACK08_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK08_LAYOUT={
  prior:[0,40,44],east:[119,23,27],start:[113,27],
  control:[79,27],launch:[78,88,28],platform:{x:73,y:26,w:4,dx:-11,dy:0,period:220},
  ledge:[57,61,25],read:[59,24],catch:[62,77,32],
  rightRecovery:[75,77,30],leftRecovery:[[62,64,29],[62,64,27]],
  shadow:[62,77,32],shadowPlane:[62,77,31],veil:[62,76,20,26],overhang:[62,76,17,20],
  shaft:{span:[12,19],treads:[11,14,17,20,23,26,28]},
  future:[0,6,10],vista:[7,10],
} as const;
export function isAuthoredPamirTrack08(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK08_ROOM&&r.x===30&&r.y===-4&&r.w===4&&r.h===2&&r.footprint?.join('/')===PAMIR_TRACK08_MASK.join('/');
}
