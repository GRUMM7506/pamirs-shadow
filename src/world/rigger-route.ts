import type {RoomDef} from './room';

export const RIGGER_ROOM='l_rigger';
export const RIGGER_MASK=['1','1'] as const;
export const RIGGER_LAYOUT={
  crown:{crown:[73,76,33],rigger:[13,16,0]},
  treads:[2,5,8,11,14],
  landing:[8,16,17],bay:[17,25,19],backWall:26,
  start:[19,18],knot:[22,18],note:[18,18],float:[77,32],
} as const;

export function isAuthoredRigger(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id===RIGGER_ROOM&&room.x===-17&&room.y===-15&&room.w===1&&room.h===2&&
    room.footprint?.join('/')===RIGGER_MASK.join('/');
}
