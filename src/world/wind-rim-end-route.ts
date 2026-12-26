import type {RoomDef} from './room';
import {RIM_WIND_ROAD_RECEIPT} from './wind-rim-road-route';
export const RIM_WIND_END_ROOM='rim_wind_end';
export const RIM_WIND_END_MASK=['01','01','11','10'] as const;
export const RIM_WIND_END_GATE=RIM_WIND_ROAD_RECEIPT;
export const RIM_WIND_END_RECEIPT='design:rim_wind_payoff';
export const RIM_WIND_END_LAYOUT={
 road:[59,23,27],west:[0,40,44],roadCollar:[57,58,28],
 start:[8,44],entry:[1,57,45],shaft:[30,33],shaftTreads:[27,30,33,36,39,42],
 control:[36,26],launch:[34,37,27],ring:[41,22],ringRoof:[41,18],ledge:[45,54,24],samovar:[50,23],lever:[54,23],
 catch:[34,54,33],retry:[38,40,30],
 ladder:[55,57],lookoutTreads:[11,14,17,20,23],ladderTreads:[26,29,32,35,38,41,44],
 vista:[45,10],upperVista:[34,54,11],
 service:[12,24,56],serviceShaft:[20,23],serviceTreads:[45,48,51,54],serviceRead:[16,55],
} as const;
export function isAuthoredRimWindEnd(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_WIND_END_ROOM&&d.x===39&&d.y===-6&&d.w===2&&d.h===4&&d.footprint?.join('/')===RIM_WIND_END_MASK.join('/');
}
