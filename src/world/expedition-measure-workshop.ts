import { build } from './expedition-build';
import { MEASURE } from './market-measure';
import type { RoomDef } from './room';

export const MEASURE_WORKSHOP_ROOM = 'r_measure_workshop';
export const MEASURE_WORKSHOP_SEAM = {top:6,floor:11} as const;
export const MEASURE_WORKSHOP_STANDS = {left:7,beam:14,right:21,y:25} as const;
export const MEASURE_WORKSHOP_STAIRS = [[24,25,23],[26,27,20],[28,29,18],[30,32,16],[33,35,14],[36,58,11]] as const;

export const isAuthoredMeasureRoom = (room:RoomDef):boolean =>
  room.id===MEASURE_WORKSHOP_ROOM&&room.x===-30&&room.y===1&&room.footprint?.join('/')==='11/10';

export const measureWorkshop=build(MEASURE_WORKSHOP_ROOM,'Мастерская мер',-30,1,['11','10'],{
  sealBoundaries:true,
  // Set the apparatus back into the cool bedrock. The staircase carries
  // the stone entry deck into the lower bay instead of hanging in the arch.
  piers:[[1,23,26],...MEASURE_WORKSHOP_STAIRS.map(([l,r,y]):[number,number,number]=>[l,r,y])],
  blocks:[
    [1,1,20,12],[21,1,23,10],[24,1,29,8],[30,1,39,4],[40,1,47,3],[48,1,58,4],
    [1,13,2,25],[3,13,4,17],
  ],
  openings:[[59,MEASURE_WORKSHOP_SEAM.top,59,MEASURE_WORKSHOP_SEAM.floor-1]],
},[
  {type:'start',x:56,y:10},
  {type:'gate',x:59,y:MEASURE_WORKSHOP_SEAM.top,h:5,flag:MEASURE.quest,style:'shutter'},
  {type:'marketMeasure',x:MEASURE_WORKSHOP_STANDS.left,y:MEASURE_WORKSHOP_STANDS.y,part:'left'},
  {type:'marketMeasure',x:MEASURE_WORKSHOP_STANDS.beam,y:MEASURE_WORKSHOP_STANDS.y,part:'beam'},
  {type:'marketMeasure',x:MEASURE_WORKSHOP_STANDS.right,y:MEASURE_WORKSHOP_STANDS.y,part:'right'},
],{
  zone:'ruins',indoor:true,dark:.48,sceneryDensity:.015,platformRating:3,puzzleRating:2,
  note:'Основания чаш на общем полу. Каждая принимает тот же рыночный эталон. Обхода за западной стеной пока нет.',
});
