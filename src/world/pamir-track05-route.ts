import type {RoomDef} from './room';

export const PAMIR_TRACK05_ROOM='p_track_05';
export const PAMIR_TRACK05_MASK=['111','100','110'] as const;
export const PAMIR_TRACK05_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK05_LAYOUT={
  prior:[30,57,61],east:[89,6,10],start:[82,10],
  shaft:{span:[18,25],treads:[11,14,17,20,23,26,29,32,35,38,40]},
  control:[34,39],ice:[31,43,40],facet:[48,50,40],ledge:[44,47,37],read:[45,36],
  catch:[44,58,47],recovery:[[44,46,44],[44,46,42]],future:[43,46,50],vista:[8,10],
} as const;
export function isAuthoredPamirTrack05(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK05_ROOM&&r.x===33&&r.y===-11&&r.w===3&&r.h===3&&r.footprint?.join('/')===PAMIR_TRACK05_MASK.join('/');
}
