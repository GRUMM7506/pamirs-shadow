import {build} from './expedition-build';
import {HORN_LAYOUT as H,HORN_ROOM,HORN_MASK,HORN_CLOUD_GATE,HORN_THREADS_GATE} from './horn-route';
import {TEA_GATE,TEA_LAYOUT as A} from './tea-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeHorn(cloudLink=false,threadsLink=false,teaLink=false):RoomDef{
  const [x,t,b]=H.cloud.horn,[l,r,y]=H.threads.horn,U=H.upperSpine,L=H.lowerSpine;
  const openings:Box[]=[];
  const ents:EntDef[]=[{type:'start',x:H.start[0],y:H.start[1]},
    {type:'hornCall',part:'upper',x:H.upperCall[0],y:H.upperCall[1]},
    {type:'hornCall',part:'lower',x:H.lowerCall[0],y:H.lowerCall[1]}];
  if(cloudLink){
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:HORN_CLOUD_GATE,style:'stone'});
  }
  if(threadsLink){
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:HORN_THREADS_GATE,style:'stone'});
  }
  const [tl,tr,ty]=A.horn;
  if(teaLink){
    openings.push([tl,ty,tr,ty]);
    ents.push({type:'gate',x:tl,y:ty,w:tr-tl+1,h:1,flag:TEA_GATE,style:'stone'});
  }
  return build(HORN_ROOM,'Рог Умеда',-23,-22,[...HORN_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[[1,6,82,10],[U.shaft[0],11,U.shaft[1],44],[73,34,85,37],
      [43,40,85,44],
      ...(teaLink?[[tl,1,tr,5]] as Box[]:[]),
      ...(threadsLink?[[l,45,r,83],[47,76,54,80]] as Box[]:[])],
    steps:[...(teaLink?A.hornTreads.map((f):Span=>[tl,tr,f]):[]),...U.treads.map((f):Span=>[U.shaft[0],U.shaft[1],f]),
      ...(threadsLink?L.treads.map((f):Span=>[l,r,f]):[])],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
