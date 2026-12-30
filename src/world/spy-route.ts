import type {RoomDef} from './room';

export const SPY_ROOM='l_spy';
export const SPY_MASK=['11'] as const;
export const SPY_LAYOUT={
  beach:{beach:[150,74,78],spy:[59,6,10],step:[153,156,77]},
  east:[48,58,11],eastStep:[42,47,13],
  bridge:[36,40,12],catch:[36,40,15],
  west:[30,35,12],lensFloor:[6,29,13],backWall:5,
  start:[54,10],lens:[17,12],
} as const;

export function isAuthoredSpy(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id===SPY_ROOM&&room.x===-9&&room.y===-14&&room.w===2&&room.h===1&&
    room.footprint?.join('/')===SPY_MASK.join('/');
}
