import {LAKE_CHIME_GATE,LAKE_CHIME_LAYOUT as C} from './lake-chime-route';
import {build} from './expedition-build';
import {LAKE_HORN_GATE,LAKE_HORN_LAYOUT as L,LAKE_HORN_MASK,LAKE_HORN_ROOM} from './lake-horn-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeLakeHorn(beachLink=false,birdLink=false,wheelLink=false,chimeLink=false):RoomDef{
  const [l,r,y]=L.hornBeach;
  const [bx,bt,bb]=L.hornBird,[wx,wt,wb]=L.hornWheel;
  const openings:Box[]=[];
  const ents:EntDef[]=[{type:'start',x:L.start[0],y:L.start[1]},
    {type:'lakeHornEcho',x:L.horn[0],y:L.horn[1]}];
  if(beachLink){
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:LAKE_HORN_GATE,style:'shutter'});
  }
  if(birdLink){
    openings.push([bx,bt,bx,bb]);
    ents.push({type:'gate',x:bx,y:bt,w:1,h:bb-bt+1,flag:LAKE_HORN_GATE,style:'shutter'});
  }
  if(wheelLink){
    openings.push([wx,wt,wx,wb]);
    ents.push({type:'gate',x:wx,y:wt,w:1,h:wb-wt+1,flag:LAKE_HORN_GATE,style:'shutter'});
  }
  const [cl,cr,cy]=C.horn;
  if(chimeLink){
    openings.push([cl,cy,cr,cy]);
    ents.push({type:'gate',x:cl,y:cy,w:cr-cl+1,h:1,flag:LAKE_CHIME_GATE,style:'stone'});
  }
  return build(LAKE_HORN_ROOM,'Рупор смотрительницы',-12,-21,[...LAKE_HORN_MASK],{
    piers:[[1,178,1]],sealBoundaries:true,openings,
    shafts:[
      [10,40,23,47],[13,28,16,47],
      [1,23,75,27],[72,11,75,27],
      [66,5,wheelLink?178:165,10],
      ...L.gaps.map(([a,b,f]):Box=>[a,11,b,f-1]),
      ...(beachLink?[[l,48,r,49]] as Box[]:[]),
      ...(chimeLink?[[cl,18,cr,22]] as Box[]:[]),
    ],
    steps:[
      ...(beachLink?[[l,r,48]] as Span[]:[]),
      ...(chimeLink?C.hornShaft.treads.map((f):Span=>[cl,cr,f]):[]),
      ...[L.lower,L.upper].flatMap(v=>v.treads.map((f):Span=>[v.shaft[0],v.shaft[1],f])),
    ],
  },ents,{zone:'lake',indoor:false,sceneryDensity:0,platformRating:5,puzzleRating:3});
}
