import type {RoomDef} from './room';
export const RIM_SHIFT_ROAD_ROOM='rim_shift_road';
export const RIM_SHIFT_ROAD_MASK=['011','110'] as const;
export const RIM_SHIFT_ROAD_GATE='all:ab:light,ab:double,fann_echo_addressed';
export const RIM_SHIFT_ROAD_RECEIPT='design:rim_shift_approach';
export const RIM_SHIFT_ROAD_LAYOUT={
 tools:[13,16,16],roof:[43,46,0],end:[13,16,33],cache:[73,76,16],toolsTreads:[11,14],roofTreads:[3,6,8],
 start:[41,10],upper:[31,59,11],rest:[74,12],restFloor:[60,83,13],shaft:[48,51],shaftTreads:[11,14,17,20],
 control:[46,22],launch:[46,54,23],good:[[36,39,23],[25,28,23]],rotten:[[42,44,23],[31,33,23]],inspection:[[46,22],[36,22]],
 ledge:[9,18,23],read:[13,22],catch:[7,58,31],retry:[55,58],retryTreads:[23,26,29],retryLocal:[[41,44,28],[44,45,26],[32,35,28],[34,35,26],[21,24,28],[23,24,26]],crystal:[52,22],
} as const;
export function isAuthoredRimShiftRoad(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_SHIFT_ROAD_ROOM&&d.x===-26&&d.y===30&&d.w===3&&d.h===2&&d.footprint?.join('/')===RIM_SHIFT_ROAD_MASK.join('/');
}
