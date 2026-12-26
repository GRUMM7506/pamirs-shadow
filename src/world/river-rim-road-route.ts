import type {RoomDef} from './room';
export const RIM_RIVER_ROAD_ROOM='rim_river_road';
export const RIM_RIVER_ROAD_MASK=['11','11'] as const;
export const RIM_RIVER_ROAD_GATE='all:boss:boar,ab:swim';
export const RIM_RIVER_ROAD_RECEIPT='design:rim_river_approach';
export const RIM_RIVER_ROAD_LAYOUT={
 moor:[13,16,0],bottom:[13,16,33],moorTreads:[3,6,9],start:[17,32],entry:[6,19,33],entryTreads:[31,28,25],
 control:[18,24],launch:[17,19,25],water:[20,25,48,32],firstRoot:[24,21,28,26],pocket:[29,21,33,24],secondRoot:[34,21,38,26],surface:[39,21,48,24],under:[20,27,48,32],
 current:[20,27,29,6],flow:.35,bank:[49,56,25],ladder:[50,53],ladderTreads:[11,13,16,19,22],ledge:[54,56,22],read:[55,21],
 service:[8,11],serviceTreads:[11,14,17,20,23,25,28,31],upper:[8,55,11],vista:[38,10],end:[43,46,0],cache:[0,6,10],
} as const;
export function isAuthoredRimRiverRoad(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_RIVER_ROAD_ROOM&&d.x===3&&d.y===14&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_RIVER_ROAD_MASK.join('/');
}
