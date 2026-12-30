import {build} from './expedition-build';
import {VARZOB_LINEN_ENTRY_GATE,VARZOB_LINEN_EXIT_GATE,VARZOB_LINEN_LAYOUT as L,VARZOB_LINEN_MASK,VARZOB_LINEN_ROOM} from './linen-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];type Span=[number,number,number];
export function makeVarzobLinen(dryingLink=false,roofLink=false):RoomDef{
 const [bl,br,b]=L.bottom,[tl,tr,t]=L.roof, openings:Box[]=[];
 const ents:EntDef[]=[
   {type:'start',x:L.start[0],y:L.start[1]},
   {type:'varzobLinenTrial',x:L.control[0],y:L.control[1]},
 ];
 if(dryingLink){openings.push([bl,b,br,b]);ents.push({type:'gate',x:bl,y:b,w:br-bl+1,h:1,flag:VARZOB_LINEN_ENTRY_GATE,style:'stone'});}
 if(roofLink){openings.push([tl,t,tr,t]);ents.push({type:'gate',x:tl,y:t,w:tr-tl+1,h:1,flag:VARZOB_LINEN_EXIT_GATE,style:'stone'});}
 return build(VARZOB_LINEN_ROOM,'Крыша на прищепках',3,-20,[...VARZOB_LINEN_MASK],{
   piers:[[1,58,1]],sealBoundaries:true,openings,
   shafts:[[11,1,16,30],[17,8,27,30],[28,17,29,30],[30,18,58,30],[43,32,46,32]],
   blocks:[[41,27,47,27],[18,16,21,16]],
   steps:[...L.shaft.treads.map((f):Span=>[11,16,f]),[...L.rightRecovery],[...L.nearRecovery],...L.settledRecovery.map((s):Span=>[...s]),...(dryingLink?[[43,46,31] as Span]:[])],
 },ents,{zone:'varzob',secret:true,indoor:false,sceneryDensity:0,platformRating:5,puzzleRating:2,
   note:'Сухая страховка под двумя полотнищами. По старой карте Насибы можно вернуться прямо к крыше мельницы.'});
}
