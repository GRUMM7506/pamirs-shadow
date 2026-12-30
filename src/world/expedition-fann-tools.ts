import {build} from './expedition-build';
import {FANN_TOOLS_GATE,FANN_TOOLS_LAYOUT as U,FANN_TOOLS_MASK,FANN_TOOLS_ROOM} from './fann-tools';
import type {EntDef,RoomDef} from './room';
import {RIM_SHIFT_ROAD_GATE,RIM_SHIFT_ROAD_LAYOUT as R} from './shift-rim-road-route';
import {FANN_PIPE_GATE,FANN_PIPE_LAYOUT as P} from './fann-pipe';
type Box=[number,number,number,number];

type Span=[number,number,number];

export function makeFannTools(sumpLink=false,pipeLink=false,shiftLink=false):RoomDef{
  const [x,t,b]=U.west,[a,z]=U.shaft.span,[g,h,f]=U.recess;
  const ents:EntDef[]=[
    {type:'start',x:U.start[0],y:U.start[1]},
    {type:'fannToolsSort',x:U.tools[0][0],y:U.tools[0][1]},
  ];
  if(sumpLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:FANN_TOOLS_GATE,style:'stone'});
  const [px,pt,pb]=P.tools;
  const openings:Box[]=sumpLink?[[x,t,x,b]]:[];
  if(pipeLink){
    openings.push([px,pt,px,pb]);
    ents.push({type:'gate',x:px,y:pt,w:1,h:pb-pt+1,flag:FANN_PIPE_GATE,style:'stone'});
  }
  if(shiftLink){openings.push([R.tools[0],R.tools[2],R.tools[1],R.tools[2]]);ents.push({type:'gate',x:R.tools[0],y:R.tools[2],w:4,h:1,flag:RIM_SHIFT_ROAD_GATE,style:'stone'});}
  return build(FANN_TOOLS_ROOM,'Стеллаж имён',-25,29,[...FANN_TOOLS_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,
    openings,
    shafts:[
      [1,5,88,10],[g,11,h,f-1],
      [a,11,z,U.lowerFloor-1],[a,24,87,U.lowerFloor-1],
      ...(shiftLink?[[R.tools[0],11,R.tools[1],15] as Box]:[]),
    ],
    steps:[...U.shaft.treads.map(([a,b,f]):Span=>[a,b,f]),...(shiftLink?R.toolsTreads.map((f):Span=>[R.tools[0],R.tools[1],f]):[])],
  },ents,{zone:'caves',indoor:true,dark:.42,sceneryDensity:.005,platformRating:4,puzzleRating:3,
    note:'По насечкам разбери общий инструмент. На нижней полке — записка о втором молотке. Верхний обратный ход свободен.'});
}
