import type {RoomDef} from './room';
export const RIM_CLOUD_ROAD_ROOM='rim_cloud_road';
export const RIM_CLOUD_ROAD_MASK=['011','110'] as const;
export const RIM_CLOUD_ROAD_GATE='all:ab:double,boss:khurshed';
export const RIM_CLOUD_ROAD_RECEIPT='design:rim_cloud_approach';
export const RIM_CLOUD_ROAD_LAYOUT={
 cloud:[103,106,0],bottom:[43,46,33],cloudTreads:[3,6,9],start:[50,30],control:[24,24],launch:[17,27,25],catch:[4,55,31],catchTreads:[[11,14,28],[14,16,26]],retryTread:[28,30,28],
 draft:[31,14,35,27],period:150,taut:[58,104],lift:.66,maxRise:-3.2,lip:[36,49,18],stairs:[[50,55,16],[56,59,13]],read:[76,10],upper:[60,88,11],end:[73,76,0],cache:[30,6,10],
} as const;
export function isAuthoredRimCloudRoad(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{return d.id===RIM_CLOUD_ROAD_ROOM&&d.x===-26&&d.y===-24&&d.w===3&&d.h===2&&d.footprint?.join('/')===RIM_CLOUD_ROAD_MASK.join('/');}
