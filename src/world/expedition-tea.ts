import {build} from './expedition-build';
import {TEA_GATE,TEA_LAYOUT as L,TEA_MASK,TEA_ROOM} from './tea-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeTea(hornLink=false):RoomDef{
  const [l,r,b]=L.tea,[a,z]=L.shaft;
  const ents:EntDef[]=[{type:'start',x:L.start[0],y:L.start[1]},
    {type:'teaRest',x:L.kettle[0],y:L.kettle[1]}];
  if(hornLink)ents.push({type:'gate',x:l,y:b,w:r-l+1,h:1,flag:TEA_GATE,style:'stone'});
  return build(TEA_ROOM,'Чай в пиале',-22,-24,[...TEA_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,
    shafts:[[8,5,52,10],[a,11,z,30],[l,23,a-1,30],
      ...(hornLink?[[l,31,r,32]] as Box[]:[])],
    steps:[...L.treads.map((f):Span=>[a,z,f]),...(hornLink?[[l,r,31]] as Span[]:[])],
    openings:hornLink?[[l,b,r,b]]:[],
  },ents,{zone:'asht',secret:true,indoor:false,wind:-.16,sceneryDensity:0,platformRating:3,puzzleRating:2});
}
