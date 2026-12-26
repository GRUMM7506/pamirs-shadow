import type {RoomDef} from './room';
export const RIM_KILN_ROAD_ROOM='rim_kiln_road';
export const RIM_KILN_ROAD_MASK=['11','11'] as const;
export const RIM_KILN_ROAD_GATE='all:ab:light,boss:bronze';
export const RIM_KILN_ROAD_RECEIPT='design:rim_kiln_approach';
export const RIM_KILN_ROAD_LAYOUT={
 kiln:[13,16,0],bottom:[13,16,33],roof:[43,46,0],cache:[0,6,10],kilnTreads:[3,6,8],
 start:[19,26],control:[30,26],vent1:[32,25],stance1:[30,26],launch1:[18,32,27],shaft1:[33,17,37,30],column1:[33,18,36,27],
 middle:[38,43,21],vent2:[39,19],stance2:[42,20],shaft2:[44,9,48,30],column2:[44,12,47,21],
 ledge:[49,53,15],read:[51,14],smooth:[25,25],crystal:[22,26],draftAccel:.66,draftCap:3.2,
 catch:[18,53,31],retry1:[33,38,29],retry2:[44,48,23],westShaft:[13,17],
 westTreads:[11,14,17,20,23,26,29,32],eastShaft:[54,57],eastTreads:[15,18,21,24,27,30],vista:[9,10],
} as const;
export function isAuthoredRimKilnRoad(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_KILN_ROAD_ROOM&&r.x===-36&&r.y===-12&&r.w===2&&r.h===2&&r.footprint?.join('/')===RIM_KILN_ROAD_MASK.join('/');
}
