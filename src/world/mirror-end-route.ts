import type {RoomDef} from './room';
export const RIM_MIRROR_END_ROOM='rim_mirror_end';
export const RIM_MIRROR_END_MASK=['1111','0001'] as const;
export const RIM_MIRROR_END_GATE='design:rim_mirror_approach';
export const RIM_MIRROR_END_RECEIPT='design:rim_mirror_payoff';
export const RIM_MIRROR_END_LAYOUT={
 road:[43,46,0],bottom:[103,106,33],roadTreads:[3,6,9,12],
 start:[109,12],shaft:[102,107],shaftTreads:[14,17,20,23,26,29,32],
 control:[67,12],launch:[63,71,13],roof:[63,71,9],ledge:[63,71,9],claim:[68,8],
 catch:[58,62,16],vista:[15,10],westTerraces:[[6,28,11],[29,46,12],[47,57,13]],eastBank:[72,101,13],
} as const;
export function isAuthoredRimMirrorEnd(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_MIRROR_END_ROOM&&r.x===-19&&r.y===-27&&r.w===4&&r.h===2&&r.footprint?.join('/')===RIM_MIRROR_END_MASK.join('/');
}
