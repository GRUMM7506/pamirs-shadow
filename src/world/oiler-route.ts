import type {RoomDef} from './room';

export const OILER_ROOM='k_oiler';
export const OILER_MASK=['11','10'] as const;
export const OILER_LAYOUT={
  lift:{lift:[43,46,50],oiler:[13,16,0]},
  bell:[48,48],returnCall:[96,41],
  liftBanks:[[67,70,41],[58,66,44],[49,57,47],[47,48,49]],
  liftReturn:[43,46,49],
  treads:[2,5,8,11],arrivalFloor:14,
  start:[19,15],bench:[27,15],note:[24,15],workFloor:[18,36,16],
} as const;

export function isAuthoredOiler(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===OILER_ROOM&&room.x===-35&&room.y===11&&room.w===2&&room.h===2&&
    room.footprint?.join('/')===OILER_MASK.join('/');
}
