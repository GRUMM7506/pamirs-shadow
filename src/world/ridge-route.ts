import type {RoomDef} from './room';
export const RIM_RIDGE_ROOM='rim_ridge_road';
export const RIM_RIDGE_MASK=['011','110'] as const;
export const RIM_RIDGE_GATE='all:ab:wall,boss:dev';
export const RIM_RIDGE_APPROACH='design:rim_ridge_approach';
export const RIM_RIDGE_LAYOUT={
 ribs:[73,76,0],bottom:[43,46,33],ribsTreads:[3,6,9,12,15,17],
 start:[47,29],control:[55,14],leftWall:[52,4,11],rightWall:[58,8,11],ceiling:[53,57,3],
 crumble:[54,56,13],launch:[58,64,8],gap:[65,68,8],finish:[69,81,8],read:[74,7],
 catch:[53,81,15],shaft:[43,49],shaftTreads:[15,18,21,24,27,30,32],
 shelter:[24,29],futureRoof:[73,76,0],futureCache:[30,6,10],
} as const;
export function isAuthoredRimRidge(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_RIDGE_ROOM&&r.x===5&&r.y===-25&&r.w===3&&r.h===2&&r.footprint?.join('/')===RIM_RIDGE_MASK.join('/');
}
