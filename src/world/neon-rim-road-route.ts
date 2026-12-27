import type {RoomDef} from './room';
export const RIM_NEON_ROAD_ROOM='rim_neon_road';
export const RIM_NEON_ROAD_MASK=['10','11','01'] as const;
export const RIM_NEON_ROAD_GATE='rim_neon_road:entry';
export const RIM_NEON_ROAD_RECEIPT='design:rim_neon_approach';
export const RIM_NEON_ROAD_LAYOUT={
 call:[59,6,10],west:[0,6,10],oldStart:[46,21],oldBrackets:[[49,49,19],[44,44,16],[40,42,13]],oldCollar:[54,59,11],
 start:[4,10],control:[20,26],launch:[10,24,27],gap:[25,34,27],beam:[28,20,31,20],beamStruts:[[28,18,28,20],[31,18,31,20]],
 target:[35,49,22],catch:[4,49,33],service:[6,9],serviceTreads:[11,14,17,20,23,25,27,30,32],
 farService:[50,53],farTreads:[22,25,28,31,33,36,39,42,44],lower:[31,58,45],read:[56,44],end:[59,40,44],cache:[29,6,10],
 windZone:[25,18,34,32],windStrength:.16,
} as const;
export function isAuthoredRimNeonRoad(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_NEON_ROAD_ROOM&&d.x===14&&d.y===2&&d.w===2&&d.h===3&&d.footprint?.join('/')===RIM_NEON_ROAD_MASK.join('/');
}
import {TILE} from '../config';
import {windGust} from '../game/player';
// One actual environmental scalar; no second independent visual phase.
export function rimNeonRoadGust(time:number){return RIM_NEON_ROAD_LAYOUT.windStrength*windGust(time);}
export function rimNeonRoadWind(px:number,py:number,time:number){
 const[l,t,r,b]=RIM_NEON_ROAD_LAYOUT.windZone,x=px/TILE,y=py/TILE;
 return x>=l&&x<r+1&&y>=t&&y<b+1?rimNeonRoadGust(time):0;
}
