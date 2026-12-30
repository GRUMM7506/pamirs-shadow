import type {RoomDef} from './room';

export const REED_ROOM='t_reed';
export const REED_MASK=['111','001','001','011','010'] as const;
export const REED_GATE='ab:double';
export const REED_LAYOUT={
  basket:{basket:[13,16,50],reed:[13,16,0]},
  split:{split:[73,76,0],reed:[43,46,84]},
  basketCabin:{x:17,y:47,w:4,dy:-33,period:400},
  start:[17,7],
  bindingNote:[18,7],
  drawing:[46,13],
  north:{span:[13,16],treads:[3,6]},
  west:[9,21,8],
  east:[37,57,8],
  heavy:{x:24,y:9,w:3},
  light:{x:29,y:9,w:4},
  pool:{left:23,right:36,surface:13,bed:14},
  recovery:[[22,23,11],[34,36,11]],
  drawingDeck:[49,52,8],
  drawingFloor:[37,53,14],
} as const;

export function isAuthoredReedBundles(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===REED_ROOM&&room.x===21&&room.y===10&&room.w===3&&room.h===5&&
    room.footprint?.join('/')===REED_MASK.join('/');
}
