import type {RoomDef} from './room';

export const CHASM_ROOM='k_chasm';
export const isAuthoredChasm=(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean=>
  r.id===CHASM_ROOM&&r.x===-4&&r.y===13&&r.w===4&&r.h===2&&r.footprint?.join('/')==='1111/0001';

export const CHASM_SENTRY={x:39,y:13,patrol:8} as const;
/** The firing lane, not collision or new traversal geometry. Safe waits sit beyond either end. */
export const CHASM_VOLLEY={west:27.5,east:52,ceiling:11.55,floor:14} as const;
