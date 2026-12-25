import type {RoomDef} from './room';

export const PAMIR_TRACK_ROOM='p_track_01';
export const PAMIR_TRACK_MASK=['11','10','11'] as const;
export const PAMIR_TRACK_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK_LAYOUT={
  back:[119,23,27],rear:[119,23,27],west:[0,6,10],start:[5,10],control:[17,42],
  launch:[10,18,43],sled:{start:[19,22,43],end:[31,34,43]},
  landing:[41,44,40],deck:[45,50,40],markerDeck:[51,56,40],marker:[54,39],
  net:[19,50,48],catch:[19,50,50],recovery:[19,22,46],
  shaft:{span:[10,16],treads:[11,14,17,20,23,26,29,32,35,38,41,43]},
  lookout:[44,7],track02:[59,40,44],rope:[13,16,50],
  backTraverse:[[28,44,16],[45,62,13],[63,82,16],[83,96,13],[97,118,11]],
  backFirst:[23,27,16],backReturn:[22,25,13],backShaft:{span:[104,112],treads:[11,14,17,20,23,26,28]},
} as const;
export function isAuthoredPamirTrack(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK_ROOM&&r.x===28&&r.y===-15&&r.w===2&&r.h===3&&r.footprint?.join('/')===PAMIR_TRACK_MASK.join('/');
}
