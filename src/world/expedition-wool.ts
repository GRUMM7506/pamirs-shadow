import {build} from './expedition-build';
import {WOOL_FOLD_GATE,WOOL_LAYOUT as W,WOOL_MASK,WOOL_ROOM,WOOL_WEST_GATE} from './wool-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeWool(rockLink=false,saltLink=false,foldLink=false):RoomDef{
  const [rx,rt,rb]=W.rock.wool,[sl,sr,sy]=W.salt.wool,[fl,fr,fy]=W.fold.wool;
  const L=W.lower,F=W.forehall;
  const openings:Box[]=[];
  const ents:EntDef[]=[{type:'start',x:W.start[0],y:W.start[1]},
    {type:'woolYarn',x:W.loom[0],y:W.loom[1]}];
  if(rockLink){
    openings.push([rx,rt,rx,rb]);
    ents.push({type:'gate',x:rx,y:rt,w:1,h:rb-rt+1,flag:WOOL_WEST_GATE,style:'shutter'});
  }
  if(saltLink){
    openings.push([sl,sy,sr,sy]);
    ents.push({type:'gate',x:sl,y:sy,w:sr-sl+1,h:1,flag:WOOL_WEST_GATE,style:'shutter'});
  }
  if(foldLink){
    openings.push([fl,fy,fr,fy]);
    ents.push({type:'gate',x:fl,y:fy,w:fr-fl+1,h:1,flag:WOOL_FOLD_GATE,style:'shutter'});
  }
  return build(WOOL_ROOM,'Шерстяной двор',-28,-13,[...WOOL_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[
      [1,6,85,10],
      [25,4,49,5], // idle loom and covered upper work apron
      [52,3,69,5], // exposed yard, not a separate room exit
      [L.shaft[0],11,L.shaft[1],L.floor-1],
      [8,19,19,L.floor-1],[24,20,27,L.floor-1], // sheltered catching shelf
      ...(foldLink?[[fl,1,fr,5] as Box]:[]),
      ...(saltLink?[[78,11,81,15],[73,12,83,15]] as Box[]:[]),
    ],
    steps:[
      ...L.treads.map((y):Span=>[L.shaft[0],L.shaft[1],y]),
      ...(foldLink?F.foldTreads.map((y):Span=>[fl,fr,y]):[]),
      ...(saltLink?[[...F.elbow],[...F.turn]] as Span[]:[]),
    ],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
