import {build} from './expedition-build';
import {UNDER_LAMP_GATE,UNDER_LAMP_LAYOUT as L,UNDER_LAMP_MASK,UNDER_LAMP_ROOM} from './under-lamp-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeUnderLamp(cutLink=false,frameLink=false):RoomDef{
  const [x,t,b]=L.east,[l,r,y]=L.roof,[s,z]=L.switchback.span;
  const [g,h,gf]=L.gap,[,,cf]=L.catch;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'underLampTrial',x:L.control[0],y:L.control[1]},
  ];
  if(cutLink){
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:UNDER_LAMP_GATE,style:'stone'});
  }
  if(frameLink){
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:UNDER_LAMP_GATE,style:'stone'});
  }
  return build(UNDER_LAMP_ROOM,'След прожектора',-12,25,[...UNDER_LAMP_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[
      [8,5,88,10],[l,1,r,10],
      [s,11,z,40],[s,36,72,40],
      [g,gf,h,cf-1],
    ],
    steps:[
      ...L.entry.treads.slice(0,-1).map((f):Span=>[l,r,f]),
      ...L.switchback.treads.map(([a,b,f]):Span=>[a,b,f]),
      [...L.net],
    ],
  },ents,{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:5,puzzleRating:1,
    note:'На нижнем настиле — тёмный просвет и меловой след; под просветом две страховки. Оба пути наверх независимы от испытания.'});
}
