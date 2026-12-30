import {build} from './expedition-build';
import {ASHT_CLOSET_ENTRY_GATE,ASHT_CLOSET_EXIT_GATE,ASHT_CLOSET_LAYOUT as L,ASHT_CLOSET_MASK,ASHT_CLOSET_ROOM} from './asht-closet-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];type Span=[number,number,number];
export function makeAshtCloset(stairsLink=false,saltLink=false):RoomDef{
 const [bl,br,b]=L.bottom,[tl,tr,t]=L.roof,openings:Box[]=[];
 const ents:EntDef[]=[
   {type:'start',x:L.start[0],y:L.start[1]},
   {type:'ashtClosetTrial',x:L.hinge[0],y:L.hinge[1]},
 ];
 if(stairsLink){openings.push([bl,b,br,b]);ents.push({type:'gate',x:bl,y:b,w:br-bl+1,h:1,flag:ASHT_CLOSET_ENTRY_GATE,style:'stone'});}
 if(saltLink){openings.push([tl,t,tr,t]);ents.push({type:'gate',x:tl,y:t,w:tr-tl+1,h:1,flag:ASHT_CLOSET_EXIT_GATE,style:'stone'});}
 return build(ASHT_CLOSET_ROOM,'Антресоль над водой',-28,-9,[...ASHT_CLOSET_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,openings,
  shafts:[[12,1,16,30],[17,12,27,20],[18,22,22,30],[23,18,58,30],[43,32,46,32]],
  blocks:[[22,22,22,25],[22,24,51,24],[17,21,22,21]],
  steps:[...L.shaft.treads.map((f):Span=>[12,16,f]),...L.shoreSteps.map((s):Span=>[...s]),...(stairsLink?[[43,46,31] as Span]:[])],
  water:[[...L.pool],[...L.poolRoof]],
 },ents,{zone:'lake',secret:true,indoor:true,dark:.32,sceneryDensity:0,platformRating:2,puzzleRating:3,
   note:'Сухие петли над водой, пузырь под сундуком и отдельная сухая антресоль.'});
}
