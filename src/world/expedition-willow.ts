import {reworkTugai} from './tugai-rework';
import {SPOOR_GATE,SPOOR_LAYOUT} from './spoor-route';
import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {WILLOW_GATE,WILLOW_LAYOUT as W,WILLOW_MASK,WILLOW_ROOM} from './willow-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeWillow(nestLink=false,oxbowLink=false,spoorLink=false):RoomDef{
  const [nx,nt,nb]=W.nest.willow,[ol,or,oy]=W.oxbow.willow;
  const [rl,rr]=W.roots.span,[bl,br,bf]=W.lowBank;
  const openings:Box[]=[],ents:EntDef[]=[{type:'start',x:W.start[0],y:W.start[1]}];
  if(nestLink){
    openings.push([nx,nt,nx,nb]);
    ents.push({type:'gate',x:nx,y:nt,w:1,h:nb-nt+1,flag:WILLOW_GATE,style:'shutter'});
  }
  if(oxbowLink){
    openings.push([ol,oy,or,oy]);
    ents.push({type:'gate',x:ol,y:oy,w:or-ol+1,h:1,flag:WILLOW_GATE,style:'shutter'});
  }
  if(spoorLink){
    const [sx,st,sb]=SPOOR_LAYOUT.willow.willow;
    openings.push([sx,st,sx,sb]);
    ents.push({type:'gate',x:sx,y:st,w:1,h:sb-st+1,flag:SPOOR_GATE,style:'shutter'});
  }
  return reworkTugai(build(WILLOW_ROOM,'Ива над омутом',14,15,[...WILLOW_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[
      ...W.banks.map(([l,r,f]):Box=>[l,f-7,r,f-1]),
      [ol,1,or,9],
      [rl,10,rr,bf-1],[bl,21,br,bf-1],...(spoorLink?[[1,22,10,27] as Box]:[]),
    ],
    steps:[
      ...W.roofTreads.map((s):Span=>[...s]),
      ...W.roots.treads.map((f):Span=>[rl,rr,f]),
    ],
    water:[[...W.shallows]],
  },ents,{zone:'tugai',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:1}));
}
