import {build} from './expedition-build';
import {SATCHEL_GATE,SATCHEL_LAYOUT as S,SATCHEL_MASK,SATCHEL_ROOM} from './satchel-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];

export function makeSatchel(stepLink=false):RoomDef{
  const [x,t,b]=S.satchel,[cl,cr,cf]=S.catch,[el,er,ef]=S.east,[bl,br,bf]=S.bagShelf;
  const openings:Box[]=stepLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[{type:'start',x:S.start[0],y:S.start[1]},
    {type:'shepherdSatchel',x:S.bag[0],y:S.bag[1]}];
  if(stepLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:SATCHEL_GATE,style:'stone'});
  return build(SATCHEL_ROOM,'Сумка пастуха',-37,-20,[...SATCHEL_MASK],{
    piers:[[1,178,1]],sealBoundaries:true,openings,
    shafts:[
      [cl,70,cr,cf-1], // Exposed side of the work niche, and a dry catching apron below.
      [140,71,148,78],
    ],
    blocks:[[bl,bf,br,bf+1],[el,ef,er-1,ef+3]],
    steps:[[...S.strap],[...S.toe],[...S.retry]],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:5,puzzleRating:2});
}
