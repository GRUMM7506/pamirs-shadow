import type {RoomDef} from './room';
export const RIM_KILN_END_ROOM='rim_kiln_end';
export const RIM_KILN_END_MASK=['1111','0010'] as const;
export const RIM_KILN_END_GATE='design:rim_kiln_approach';
export const RIM_KILN_END_RECEIPT='design:rim_kiln_payoff';
export const RIM_KILN_END_LAYOUT={
 road:[43,46,0],bottom:[73,76,33],roadTreads:[3,6,8],start:[79,12],
 shaft:[72,77],shaftTreads:[11,14,17,20,23,26,29,32],control:[45,12],mark:[45,12],
 reflectors:[[37,10],[53,10]],backs:[36,54],fins:[40,50],baffleRows:[8,10],crystal:[42,12],
 stance:[41,49,13],treads:[[44,46,10],[44,46,8]],nicheCover:[48,4,7],ledge:[47,51,8],
 claim:[51,7],escape:[52,53,8],vista:[15,10],eastVista:[100,12],
} as const;
export function isAuthoredRimKilnEnd(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_KILN_END_ROOM&&r.x===-37&&r.y===-14&&r.w===4&&r.h===2&&r.footprint?.join('/')===RIM_KILN_END_MASK.join('/');
}
