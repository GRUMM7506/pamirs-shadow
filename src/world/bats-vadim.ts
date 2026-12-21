import type {RoomDef} from './room';
export const VADIM_BATS={x:31,y:27} as const;
export const VADIM_SOMON={x:22,y:12} as const;
export const isAuthoredBats=(r:RoomDef):boolean =>
  r.id==='k_bats'&&r.x===-21&&r.y===12&&r.footprint?.join('/')==='001111/111001';
export const isAuthoredVadimSomon=(r:RoomDef):boolean =>
  r.id==='c_teahouse'&&r.x===4&&r.y===5&&r.footprint?.join('/')==='11';
