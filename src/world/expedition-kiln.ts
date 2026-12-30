import { build } from './expedition-build';
import { KILN_GATE,KILN_LAYOUT as K,KILN_MASK,KILN_ROOM } from './kiln-route';
import {RIM_KILN_ROAD_GATE,RIM_KILN_ROAD_LAYOUT as R} from './kiln-rim-road-route';
import type { EntDef,RoomDef } from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeKiln(gaugeLink=false,rimLink=false):RoomDef{
  const [x,t,b]=K.gauge.kiln,L=K.lower,f=K.arena[2];
  const openings:Box[]=gaugeLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:K.start[0],y:K.start[1]},
    {type:'kilnTrial',x:K.gong[0],y:K.gong[1]},
  ];
  if(gaugeLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:KILN_GATE,style:'light'});
  if(rimLink){openings.push([13,0,16,0]);ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:RIM_KILN_ROAD_GATE,style:'light'});}
  return build(KILN_ROOM,'Круглая печь',-36,-10,[...KILN_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[
      [22,4,88,f-1],...(rimLink?[[13,4,21,10],[13,1,16,3]] as Box[]:[]),
      [L.west[0],f,L.west[1],L.floor-1],[L.east[0],f,L.east[1],L.floor-1],
      [L.west[0],18,L.east[1],L.floor-1],
    ],
    steps:[
      [...K.refuge],...(rimLink?R.kilnTreads.map((y):Span=>[13,16,y]):[]),
      ...[L.west,L.east].flatMap(([l,r])=>L.treads.map((y):Span=>[l,r,y])),
    ],
  },ents,{zone:'ruins',indoor:true,dark:.26,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
