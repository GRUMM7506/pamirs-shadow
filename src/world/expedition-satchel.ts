import {build} from './expedition-build';
import {SATCHEL_GATE,SATCHEL_LAYOUT as S,SATCHEL_MASK,SATCHEL_ROOM} from './satchel-route';
import {SHEARS_GATE,SHEARS_LAYOUT} from './shears-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];

export function makeSatchel(stepLink=false,shearsLink=false):RoomDef{
  const [x,t,b]=S.satchel,[cl,cr,cf]=S.catch,[el,er,ef]=S.east,[bl,br,bf]=S.bagShelf;
  const [sl,sr,sy]=SHEARS_LAYOUT.satchel,A=SHEARS_LAYOUT.satchelApproach,[al,ar]=A.spine;
  const openings:Box[]=stepLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[{type:'start',x:S.start[0],y:S.start[1]},
    {type:'shepherdSatchel',x:S.bag[0],y:S.bag[1]}];
  if(stepLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:SATCHEL_GATE,style:'stone'});
  if(shearsLink){
    openings.push([sl,sy,sr,sy]);
    ents.push({type:'gate',x:sl,y:sy,w:sr-sl+1,h:1,flag:SHEARS_GATE,style:'stone'});
  }
  return build(SATCHEL_ROOM,'Сумка пастуха',-37,-20,[...SATCHEL_MASK],{
    piers:[[1,178,1]],sealBoundaries:true,openings,
    shafts:[
      [cl,70,cr,cf-1], // Exposed side of the work niche, and a dry catching apron below.
      [140,71,148,78],
      ...(shearsLink?[[31,76,120,81],[40,50,57,54],[40,29,57,33],

        [al,11,ar,81],[48,6,166,10],[sl,1,sr,5],
        ...A.upperTerraces.map(([l,r,f]):Box=>[l,11,r,f-1])] as Box[]:[]),
    ],
    blocks:[[bl,bf,br,bf+1],[el,ef,er-1,ef+3]],
    steps:[[...S.strap],[...S.toe],[...S.retry],
      ...(shearsLink?[...A.steps.map((f):[number,number,number]=>[al,ar,f]),
        [al,ar,75],[al,ar,78],[al,ar,80],
        ...A.roofTreads.map((f):[number,number,number]=>[sl,sr,f])] as [number,number,number][]:[])],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:5,puzzleRating:2});
}
