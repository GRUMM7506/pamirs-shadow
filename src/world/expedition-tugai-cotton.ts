import { TUGAI_MOOR_GATE,MOOR_FARE_GATE,TUGAI_MOOR_LAYOUT as M } from './moor-route';
import { build } from './expedition-build';
import { TUGAI_COTTON_GATE,TUGAI_COTTON_LAYOUT as L,TUGAI_COTTON_MASK,TUGAI_COTTON_ROOM } from './cotton-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
export function makeTugaiCotton(netLink=false,moorLink=false,fareLink=false):RoomDef {
  const [x,t,b]=L.east;
  const openings:Box[]=netLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'cottonBaleTrial',x:L.control[0],y:L.control[1]},
  ];
  if(netLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:TUGAI_COTTON_GATE,style:'shutter'});
  const [mx,mt,mb]=M.cotton,[fx,ft,fb]=M.fare;
  if(moorLink){
    openings.push([mx,mt,mx,mb]);
    ents.push({type:'gate',x:mx,y:mt,w:1,h:mb-mt+1,flag:TUGAI_MOOR_GATE,style:'shutter'});
  }
  if(fareLink){
    openings.push([fx,ft,fx,fb]);
    ents.push({type:'gate',x:fx,y:ft,w:1,h:fb-ft+1,flag:MOOR_FARE_GATE,style:'shutter'},
      {type:'moorFare',x:M.fareControl[0],y:M.fareControl[1]});
  }
  const shafts:Box[]=[
    // The upper ramp and lower return cross the same x coordinates at
    // different heights. Leave a real solid roof between the two runs.
    [39,4,58,10],[31,5,38,12],[23,7,30,14],[15,9,22,16],[9,11,14,18],[5,15,8,21],
    [9,20,13,24],[14,21,18,27],[19,24,23,30],[24,27,26,33],[27,30,28,36],
    // The right middle cell is not owned. Its lower roof at y34 stays
    // intact, including the small x29 cheek at the bend.
    [29,34,29,36],[30,35,35,38],[36,35,42,39],[43,35,49,42],[50,35,51,43],
    [52,35,56,45],
    ...(moorLink||fareLink?[[1,19,4,21],[3,22,4,27],[1,23,2,27]] as Box[]:[]),
  ];
  return build(TUGAI_COTTON_ROOM,'Хлопковая пристань',5,17,[...TUGAI_COTTON_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,shafts,water:[[...L.water]],
    steps:moorLink||fareLink?M.cottonShaft.treads.slice(0,-1).map(f=>[M.cottonShaft.span[0],M.cottonShaft.span[1],f]):[],
  },ents,{zone:'tugai',indoor:false,dark:.1,sceneryDensity:0,platformRating:5,puzzleRating:2,
    note:'Тюк идёт вниз по настилу, поворачивает у балки и скатывается к воде. На сухом выступе есть страховочная верёвка; проход назад свободен.'});
}
