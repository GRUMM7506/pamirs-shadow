import {reworkTugai} from './tugai-rework';
import {WILLOW_GATE,WILLOW_LAYOUT} from './willow-route';
import {build} from './expedition-build';
import {EMPTY_NEST_GATE,EMPTY_NEST_LAYOUT as N,EMPTY_NEST_MASK,EMPTY_NEST_ROOM} from './empty-nest-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeEmptyNest(splitLink=false,willowLink=false):RoomDef{
  const [x,t,b]=N.split.nest,[pl,pr]=N.perchStairs.span,[ll,lr]=N.lowerStairs.span;
  const openings:Box[]=splitLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:N.start[0],y:N.start[1]},
    {type:'tugaiNestTwigs',x:N.twigs[0],y:N.twigs[1]},
    {type:'tugaiNestPerch',x:N.perch[0],y:N.perch[1]},
    {type:'tugaiNestBoar',x:N.boar[0],y:N.boar[1]},
  ];
  if(splitLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,style:'shutter',flag:EMPTY_NEST_GATE});
  if(willowLink){
    const [x,t,b]=WILLOW_LAYOUT.nest.nest;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,style:'shutter',flag:WILLOW_GATE});
  }
  return reworkTugai(build(EMPTY_NEST_ROOM,'Пустое гнездо',17,15,[...EMPTY_NEST_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[
      [77,22,88,27],[ll,21,lr,45],
      [63,19,72,24],[49,18,62,21],[18,18,48,20],
      [12,5,27,10],...(willowLink?[[1,6,11,10] as Box]:[]),[pl,12,pr,20],[19,11,20,11],
      [63,40,84,45],
    ],
    steps:[
      ...N.perchStairs.treads.map((f):Span=>[pl,pr,f]),
      ...N.lowerStairs.treads.map((f):Span=>[ll,lr,f]),
      [19,20,11],
    ],
    blocks:[[79,43,84,43]],
  },ents,{zone:'tugai',indoor:true,dark:.15,sceneryDensity:0,platformRating:4,puzzleRating:1}));
}
