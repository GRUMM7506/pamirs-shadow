import {build} from './expedition-build';
import {CLOUD_PASTURE_GATE,CLOUD_PASTURE_LAYOUT as C,CLOUD_PASTURE_MASK,CLOUD_PASTURE_ROOM} from './cloud-pasture-route';
import type {EntDef,RoomDef} from './room';
type Span=[number,number,number];
export function makeCloudPasture(shearsLink=false):RoomDef{
  const [x,t,b]=C.cloud,[l,r]=C.lookoutSpine.shaft;
  const ents:EntDef[]=[{type:'start',x:C.start[0],y:C.start[1]},
    {type:'cloudLookout',x:C.lookout[0],y:C.lookout[1]}];
  if(shearsLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:CLOUD_PASTURE_GATE,style:'stone'});
  return build(CLOUD_PASTURE_ROOM,'Выпас над облаками',-28,-22,[...CLOUD_PASTURE_MASK],{
    piers:[[1,148,1]],sealBoundaries:true,
    openings:shearsLink?[[x,t,x,b]]:[],
    shafts:[[1,21,51,27],[32,28,40,32],[52,20,76,25],[77,20,99,27],
      [l,11,r,27],[l,5,143,10]],
    steps:[...C.lips.map((v):Span=>[...v]),[...C.toe],[...C.farToe],...C.lookoutSpine.treads.map((f):Span=>[l,r,f])],
  },ents,{zone:'asht',secret:true,indoor:false,wind:-.34,sceneryDensity:0,platformRating:5,puzzleRating:2});
}
