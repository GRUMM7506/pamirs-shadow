import {build} from './expedition-build';
import {SHEARS_GATE,SHEARS_LAYOUT as S,SHEARS_MASK,SHEARS_ROOM} from './shears-route';
import type {EntDef,RoomDef} from './room';
export function makeShears(satchelLink=false):RoomDef{
  const [l,r,y]=S.shears;
  const ents:EntDef[]=[{type:'start',x:S.start[0],y:S.start[1]},
    {type:'shearsYard',x:S.station[0],y:S.station[1]}];
  if(satchelLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:SHEARS_GATE,style:'stone'});
  return build(SHEARS_ROOM,'Площадка стригаля',-32,-21,[...SHEARS_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,
    openings:satchelLink?[[l,y,r,y]]:[],
    shafts:[[l,9,23,13],[24,7,27,11],[28,5,116,10],
      ...(satchelLink?[[l,14,r,15] as [number,number,number,number]]:[])],
    steps:satchelLink?[[l,r,14]]:[],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
