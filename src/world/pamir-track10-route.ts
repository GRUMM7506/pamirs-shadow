import type {RoomDef} from './room';

export const PAMIR_TRACK10_ROOM='p_track_10';
export const PAMIR_TRACK10_MASK=['110','010','011'] as const;
export const PAMIR_TRACK10_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK10_LAYOUT={
  prior:[13,16,0],bottom:[43,46,50],start:[47,48],priorSteps:[[13,16,3],[13,19,6],[13,19,9]],
  shaft:{span:[31,34],treads:[11,14,17,20,23,26,29,32,35,38,41,44,47]},
  control:[35,44],launch:[35,38,45],facet:[42,44,45],band1:[46,49,42],retry1:[48,41],
  first:[53,38],second:[62,39],band2:[66,72,43],retry2:[70,42],
  ceiling:[67,72,37],doubleLaunch:[67,72,43],band3:[78,85,37],rope:[82,36],
  catch:[31,88,49],pogoRecovery:[39,41,47],ringRecovery:[[50,51,46],[50,51,44]],doubleRecovery:[[73,75,46],[73,75,44]],future:[13,16,0],vista:[9,10],
} as const;
export function isAuthoredPamirTrack10(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK10_ROOM&&r.x===28&&r.y===-9&&r.w===3&&r.h===3&&r.footprint?.join('/')===PAMIR_TRACK10_MASK.join('/');
}
