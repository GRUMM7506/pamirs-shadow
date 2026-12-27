import type {RoomDef} from './room';
import {RIM_CLOUD_ROAD_RECEIPT} from './cloud-rim-road-route';
export const RIM_CLOUD_END_ROOM='rim_cloud_end';
export const RIM_CLOUD_END_MASK=['1111','0010'] as const;
export const RIM_CLOUD_END_GATE=RIM_CLOUD_ROAD_RECEIPT;
export const RIM_CLOUD_END_RECEIPT='design:rim_cloud_payoff';
export const RIM_CLOUD_END_LAYOUT={
 road:[73,76,0],bottom:[73,76,33],roadTreads:[3,6,8],bridge:[73,76,31],start:[79,32],entry:[64,87,33],
 samovar:[23,10],host:[13,10],vista:[30,10],ladder:[84,87],ladderTreads:[11,14,17,20,23,26,29,32],westTerrace:[7,32,11],middleTerrace:[33,54,13],eastTerrace:[55,83,11],eastVista:[104,10]
} as const;
export function isAuthoredRimCloudEnd(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{return d.id===RIM_CLOUD_END_ROOM&&d.x===-26&&d.y===-26&&d.w===4&&d.h===2&&d.footprint?.join('/')===RIM_CLOUD_END_MASK.join('/');}
