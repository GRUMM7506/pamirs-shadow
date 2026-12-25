import type {RoomDef} from './room';

export const PAMIR_TRACK07_ROOM='p_track_07';
export const PAMIR_TRACK07_MASK=['111','100','111'] as const;
export const PAMIR_TRACK07_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK07_LAYOUT={
  prior:[73,76,50],roof:[73,76,0],start:[82,10],roofSteps:[[73,76,3],[73,79,6],[73,79,9]],
  shaft:{span:[10,17],treads:[11,14,17,20,23,26,29,32,35,38,41,44,47]},
  control:[23,47],leftWall:[20,35,43],rightWall:[26,41,44],ceiling:[21,25,34],
  facet:[26,28,41],ring:[32,38],ledge:[36,40,41],read:[37,40],catch:[21,43,48],
  recovery:[[41,43,45],[41,43,43]],futureWest:[0,40,44],futureEast:[89,6,10],vista:[73,43],
} as const;
export function isAuthoredPamirTrack07(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK07_ROOM&&r.x===34&&r.y===-5&&r.w===3&&r.h===3&&r.footprint?.join('/')===PAMIR_TRACK07_MASK.join('/');
}
