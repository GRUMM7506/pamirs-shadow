import {RUINS_PALM_EXIT_GATE,RUINS_PALM_LAYOUT as L} from './palm-route';
import { build } from './expedition-build';

export const FRESCO_HALL_ROOM='r_frescoes';
export const FRESCO_HALL_HATCH=13;
export const FRESCO_HALL_PANELS={
  a:{x:8,y:22,id:'ruins_hall_a'},
  b:{x:76,y:10,id:'ruins_hall_b'},
} as const;
export const FRESCO_HALL_WALKWAYS=[[32,41,10],[46,57,10]] as const;
export const FRESCO_HALL_RESTORATION=[[17,25,11],[18,24,14],[19,25,17],[18,23,20]] as const;
export const FRESCO_HALL_ACCESS=[[10,18,2],[11,19,5],[10,18,8]] as const;

export function makeFrescoHall(palmLink=false){return build(FRESCO_HALL_ROOM,'Зал фресок',-21,3,['111','100'],{
  sealBoundaries:true,
  piers:[[1,28,23]],
  blocks:[
    [1,1,9,4],[17,1,28,3],[29,1,57,2],[58,1,66,4],...(palmLink?[[67,1,72,3],[77,1,83,3]] as [number,number,number,number][]:[[67,1,83,3] as [number,number,number,number]]),[84,1,88,15],
    [1,11,16,16],[26,11,29,15],[30,12,32,15],[33,15,55,15],
    [56,12,60,15],[61,11,83,15],
    [1,17,3,22],[26,16,29,16],[26,17,28,22],
  ],
  steps:[...FRESCO_HALL_ACCESS,...FRESCO_HALL_RESTORATION,...FRESCO_HALL_WALKWAYS,...(palmLink?L.hallSteps:[])]
    .map(([l,r,y]):[number,number,number]=>[l,r,y]),
  openings:[[0,6,0,10],[FRESCO_HALL_HATCH,0,FRESCO_HALL_HATCH+3,0],...(palmLink?[[73,0,76,0] as [number,number,number,number]]:[])],
},[
  {type:'start',x:9,y:10},
  {type:'fresco',...FRESCO_HALL_PANELS.a},
  {type:'fresco',...FRESCO_HALL_PANELS.b},
  {type:'enemy',kind:'guardian',x:43,y:14},
  ...(palmLink?[{type:'gate',x:73,y:0,w:4,h:1,flag:RUINS_PALM_EXIT_GATE,style:'stone'}]:[]),
],{
  zone:'ruins',indoor:true,dark:.44,sceneryDensity:.016,platformRating:5,
  note:'От входа с верхнего рынка можно уйти наверх к колоннам или посмотреть две росписи. Реставрационные балки позволяют не драться со стражем.',
});}
export const frescoHall=makeFrescoHall();
