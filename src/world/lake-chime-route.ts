import type {RoomDef} from './room';

export const LAKE_CHIME_ROOM='l_chime';
export const LAKE_CHIME_MASK=['111100','000100','000111'] as const;
export const LAKE_CHIME_GATE='design:net';
export const LAKE_CHIME_LAYOUT={
  bird:[43,46,0],birdFloor:[103,106,50],chimeBird:[103,106,50],horn:[13,16,17],hornFloor:[163,166,50],chimeHorn:[163,166,50],
  start:[136,46],pipeA:[82,10],pipeB:[33,10],receiver:[57,10],reflector:[57,10],
  water:[[40,14,53,14],[62,14,75,14]],reflect:[49,14],reflect2:[67,14],
  tubePivotHeight:31,receiverPivotHeight:52,
  westBank:[4,35,11],eastBank:[80,118,11],island:[54,61,11],
  shores:[[36,39,13],[76,79,13]],piers:[[44,47,12],[68,71,12]],recovery:[[52,53,13],[62,63,13]],
  lower:[91,178,47],shaft:{span:[98,111],treads:[11,14,17,20,23,26,29,32,35,38,41,44]},
  birdShaft:{span:[43,46],treads:[3,6,9]},hornShaft:{span:[13,16],treads:[20,23,26]},
  birdSafe:[54,10],hornSafe:[20,27],rim:[13,16,0],vista:[9,10],
} as const;
export function isAuthoredLakeChime(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===LAKE_CHIME_ROOM&&r.x===-17&&r.y===-23&&r.w===6&&r.h===3&&r.footprint?.join('/')===LAKE_CHIME_MASK.join('/');
}
