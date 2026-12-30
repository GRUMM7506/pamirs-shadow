import {build} from './expedition-build';
import {FANN_PIPE_GATE,FANN_PIPE_LAYOUT as P,FANN_PIPE_MASK,FANN_PIPE_ROOM} from './fann-pipe';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeFannPipe(toolsLink=false,siphonLink=false):RoomDef{
  const [x,t,b]=P.west,[l,r,y]=P.roof,[a,z]=P.shaft.span;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:P.start[0],y:P.start[1]},
    {type:'fannPipeTrial',x:P.strike[0],y:P.strike[1],w:P.strike[2]},
  ];
  if(toolsLink){
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:FANN_PIPE_GATE,style:'stone'});
  }
  if(siphonLink){
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:FANN_PIPE_GATE,style:'stone'});
  }
  return build(FANN_PIPE_ROOM,'Поющая труба',-23,28,[...FANN_PIPE_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[
      [l,1,r,13],[...P.entryPool],[22,1,25,4],
      [26,1,30,4],[31,1,33,7],[34,5,58,10],
      [a,11,z,27],[31,23,39,27],[39,19,58,27],[...P.water],
    ],
    steps:[
      ...P.shaft.treads.slice(0,-1).map((f):Span=>[a,z,f]),
      [...P.high],
    ],
    water:[[l,y,r,13],[...P.entryPool],[...P.water]],
    bells:[[...P.entryAir]],
  },ents,{zone:'caves',indoor:true,dark:.44,sceneryDensity:.005,platformRating:5,puzzleRating:1,
    note:'Низкая грань звенит от удара, высокая скоба держит вес. При промахе вода, рядом сухой край; обычный обратный ход независим.'});
}
