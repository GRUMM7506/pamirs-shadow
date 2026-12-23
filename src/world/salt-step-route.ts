import type {RoomDef} from './room';

export const STEP_ROOM='a_step';
export const STEP_MASK=['011','010','111','010'] as const;
export const STEP_SPUR_GATE='design:west';
export const STEP_ROCK_GATE='all:ab:wall,design:west';

export const STEP_LAYOUT={
  spur:{spur:[0,57,61],step:[89,40,44],collar:[1,57,40,61],join:[39,40,62]},
  rock:{rock:[13,16,17],step:[43,46,67],shaft:[13,18,16,20],jambs:[12,17,22,23],catchTreads:[21,24,27]},
  start:[81,44],rockStart:[48,44],slick:[20,27,43],rough:[13,19,43],study:[14,42],catch:[9,31,47],
  saltFoot:[9,11,45],approach:[29,45],satchel:[30,6,10],
  travel:{shaft:[43,46],treads:[45,47,50,53,56,59,62,65],bank:[47,88,45]},
} as const;

export function isAuthoredSaltStep(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===STEP_ROOM&&r.x===-33&&r.y===-16&&r.w===3&&r.h===4&&r.footprint?.join('/')===STEP_MASK.join('/');
}
