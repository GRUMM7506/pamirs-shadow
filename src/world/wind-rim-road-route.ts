import {TILE} from '../config';
import {windGust} from '../game/player';
import type {RoomDef} from './room';

export const RIM_WIND_ROAD_ROOM='rim_wind_road';
export const RIM_WIND_ROAD_MASK=['11','11'] as const;
export const RIM_WIND_ROAD_GATE='all:boss:leopard,ab:hook';
export const RIM_WIND_ROAD_RECEIPT='design:rim_wind_approach';
export const RIM_WIND_ROAD_WIND=.25;
export const RIM_WIND_ROAD_LAYOUT={
 track:[89,6,10],prior:[89,6,10],west:[0,6,10],end:[59,23,27],cache:[43,46,0],
 start:[6,10],entry:[1,18,11],leftShaft:[11,14],leftTreads:[11,14,17,20,22],
 control:[16,23],launch:[11,17,24],first:[21,19],firstRoof:[21,15],
 middle:[24,29,21],stop:[28,20],second:[32,16],secondRoof:[32,12],
 ledge:[36,43,18],read:[39,17],catch:[18,43,29],retryLocal:[[18,20,27],[30,31,27],[30,31,24],[30,31,22]],
 rightShaft:[44,47],rightTreads:[11,14,17,20,23,26,28],upperVista:[39,55,11],vista:[51,10],lowerRest:[48,56,28],rest:[52,27],
 zones:[[18,24,16,24],[30,36,13,22]],
} as const;
export function isAuthoredRimWindRoad(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_WIND_ROAD_ROOM&&d.x===37&&d.y===-5&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_WIND_ROAD_MASK.join('/');
}
/** The first ring is still in the lull; the second settles on the falling gust.
 * The phase and horizontal local wind use the same native gust clock. */
export function rimWindRoadPhase(time:number):0|1|2{
 const gust=windGust(time);
 if(gust<=.66)return 1;
 if(gust>=.78&&Math.cos(time*.02)<0)return 2;
 return 0;
}
export function rimWindRoadWind(px:number,py:number,time:number):number{
 const x=px/TILE,y=py/TILE;
 for(const [i,[l,r,t,b]] of RIM_WIND_ROAD_LAYOUT.zones.entries())if(x>=l&&x<r&&y>=t&&y<b)return (i===0?-1:1)*RIM_WIND_ROAD_WIND*windGust(time);
 return 0;
}
