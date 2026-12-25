import type {RoomDef} from './room';
export const RUINS_PALM_ROOM='r_palm';
export const RUINS_PALM_MASK=['11','01'] as const;
export const RUINS_PALM_ENTRY_GATE='ab:light';
export const RUINS_PALM_EXIT_GATE='design:discover_r_palm';
export const RUINS_PALM_LAYOUT={
 shrine:[0,6,10],east:[59,23,27],bottom:[13,16,16],hall:[73,76,0],hallSafe:[78,10],start:[54,27],
 lamp:[33,4],baffle:[26,3,26,6],beam:[27,35],control:[31,10],stance:[19,10],screenY:10.65,bowl:[18,10],read:[9,10],deck:[6,53,11],
 shaft:{span:[37,43],treads:[11,14,17,20,23,26]},exitSteps:[[13,16,11],[13,16,14]],
 hallSteps:[[73,76,3],[73,75,6],[73,75,8]],
} as const;
export function isAuthoredRuinsPalm(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RUINS_PALM_ROOM&&r.x===-19&&r.y===2&&r.w===2&&r.h===2&&r.footprint?.join('/')===RUINS_PALM_MASK.join('/');
}
