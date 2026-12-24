import {LAKE_CHIME_GATE,LAKE_CHIME_LAYOUT as C} from './lake-chime-route';
import {build} from './expedition-build';
import {BIRD_LAYOUT as B,BIRD_MASK,BIRD_GATE,BIRD_ROOM} from './bird-route';
import {LAKE_HORN_GATE,LAKE_HORN_LAYOUT as L} from './lake-horn-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeBird(crownLink=false,hornLink=false,chimeLink=false):RoomDef{
  const [l,r,y]=B.bird,[hx,ht,hb]=L.bird;
  const ents:EntDef[]=[{type:'start',x:B.start[0],y:B.start[1]},
    {type:'birdLookout',x:B.perch[0],y:B.perch[1]}];
  if(crownLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:BIRD_GATE,style:'shutter'});
  if(hornLink)ents.push({type:'gate',x:hx,y:ht,w:1,h:hb-ht+1,flag:LAKE_HORN_GATE,style:'shutter'});
  const [cl,cr,cy]=C.bird;
  if(chimeLink)ents.push({type:'gate',x:cl,y:cy,w:cr-cl+1,h:1,flag:LAKE_CHIME_GATE,style:'stone'});
  return build(BIRD_ROOM,'Гнездо над лодками',-15,-20,[...BIRD_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,
    openings:[...(crownLink?[[l,y,r,y]] as Box[]:[]),...(hornLink?[[hx,ht,hx,hb]] as Box[]:[]),...(chimeLink?[[cl,cy,cr,cy]] as Box[]:[])],
    shafts:[
      [39,57,51,64],[43,47,46,64],
      [39,41,79,46],[76,35,79,46],
      [35,35,75,37],[35,26,38,37],
      [35,20,52,25],[46,11,49,25],
      [8,5,80,10],
      ...(hornLink?[[81,ht,88,hb]] as Box[]:[]),
      ...(crownLink?[[l,65,r,66]] as Box[]:[]),
      ...(chimeLink?[[cl,1,cr,4]] as Box[]:[]),
    ],
    steps:[
      ...(crownLink?[[l,r,65]] as Span[]:[]),
      ...(chimeLink?C.birdShaft.treads.map((f):Span=>[cl,cr,f]):[]),
      ...[B.lower,B.east,B.west,B.upper].flatMap(v=>v.treads.map((f):Span=>[v.shaft[0],v.shaft[1],f])),
    ],
  },ents,{zone:'lake',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
