import type {RoomDef} from './room';

export const BIRD_ROOM='l_bird';
export const BIRD_MASK=['111','010','011','010'] as const;
export const BIRD_GATE='design:net';
export const BIRD_LAYOUT={
  crown:[163,166,17],bird:[43,46,67],start:[49,64],perch:[54,10],lookout:[72,10],
  chime:[43,46,0],horn:[89,6,10],crownTreads:[28,25,22,20],
  lower:{shaft:[43,46],treads:[62,59,56,53,50,47]},
  east:{shaft:[76,79],treads:[44,41,38]},
  west:{shaft:[35,38],treads:[35,32,29,26]},
  upper:{shaft:[46,49],treads:[23,20,17,14,11]},
} as const;

export function isAuthoredBird(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===BIRD_ROOM&&r.x===-15&&r.y===-20&&r.w===3&&r.h===4&&r.footprint?.join('/')===BIRD_MASK.join('/');
}
