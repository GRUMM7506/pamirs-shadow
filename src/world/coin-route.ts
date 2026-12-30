import type {RoomDef} from './room';
export const RUINS_COIN_ROOM='r_coin';
export const RUINS_COIN_MASK=['10','11'] as const;
export const RUINS_COIN_ENTRY_GATE='all:sogd_public:open,design:lift,r_measure_left,r_measure_right';
export const RUINS_COIN_EXIT_GATE='design:discover_r_coin';
export const RUINS_COIN_LAYOUT={
 pivot:[0,6,10],east:[59,23,27],scale:[29,108,112],west:[0,6,10],
 start:[54,27],measures:[[39,27],[44,27]],pickup:[32,27],launch:[29,58,28],
 cage:[24,27,26],crest:[16,19,21],cageRest:[24,27,26],cageTop:[16,19,21],ledge:[9,12,18],read:[10,17],
 catch:[4,28,31],retry:[26,28,29],shaft:{span:[4,7],treads:[11,14,17,20,23,26,29]},
 pivotShaft:{span:[21,24],treads:[11,14,17,20,23,26,29,32,35],last:[21,22,35]},
 scaleBay:[20,28,113],scaleLip:[18,19,113],scaleSafe:[25,112],
} as const;
export function isAuthoredRuinsCoin(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RUINS_COIN_ROOM&&r.x===-34&&r.y===-1&&r.w===2&&r.h===2&&r.footprint?.join('/')===RUINS_COIN_MASK.join('/');
}
