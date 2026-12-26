import type {RoomDef} from './room';
export const RIM_MIRROR_ROAD_ROOM='rim_mirror_road';
export const RIM_MIRROR_ROAD_MASK=['11','11'] as const;
export const RIM_MIRROR_ROAD_GATE='all:ab:swim,ab:double,boss:nahang';
export const RIM_MIRROR_ROAD_RECEIPT='design:rim_mirror_approach';
export const RIM_MIRROR_ROAD_LAYOUT={
 chime:[13,16,0],bottom:[13,16,33],roof:[43,46,0],cache:[0,6,10],chimeTreads:[3,6,8],
 start:[18,24],control:[19,24],bank:[18,20,25],entrySill:[24,20,29,24],
 water:[21,25,48,32],pocket:[30,19,36,24],pocketShelf:[30,33,24],rest:[32,23],keel:[34,36,25],
 lip:[37,19,46,21],current:[37,25,12,4],flow:-4.6,period:200,
 ledge:[49,56,21],read:[53,20],glints:[[25,24],[28,24],[34,18]],shaft:[13,17],
 shaftTreads:[12,15,18,21,23,26,29,32],returnShaft:[53,56],returnTreads:[15,18],gallery:[18,52,15],
} as const;
export function isAuthoredRimMirrorRoad(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===RIM_MIRROR_ROAD_ROOM&&r.x===-17&&r.y===-25&&r.w===2&&r.h===2&&r.footprint?.join('/')===RIM_MIRROR_ROAD_MASK.join('/');
}
