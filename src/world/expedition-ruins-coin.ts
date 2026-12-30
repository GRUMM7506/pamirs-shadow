import {build} from './expedition-build';
import {RUINS_COIN_ENTRY_GATE,RUINS_COIN_EXIT_GATE,RUINS_COIN_LAYOUT as L,RUINS_COIN_MASK,RUINS_COIN_ROOM} from './coin-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];type Span=[number,number,number];
export function makeRuinsCoin(pivotLink=false,scaleLink=false):RoomDef{
 const [ex,et,eb]=L.east,[wx,wt,wb]=L.west,openings:Box[]=[];
 const ents:EntDef[]=[
   {type:'start',x:L.start[0],y:L.start[1]},
   {type:'ruinsCoinTrial',x:L.pickup[0],y:L.pickup[1]},
 ];
 if(pivotLink){openings.push([ex,et,ex,eb]);ents.push({type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:RUINS_COIN_ENTRY_GATE,style:'stone'});}
 if(scaleLink){openings.push([wx,wt,wx,wb]);ents.push({type:'gate',x:wx,y:wt,w:1,h:wb-wt+1,flag:RUINS_COIN_EXIT_GATE,style:'stone'});}
 return build(RUINS_COIN_ROOM,'Гирька без числа',-34,-1,[...RUINS_COIN_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,openings,
  shafts:[[1,5,28,10],[4,11,7,30],[8,12,28,30],[29,18,58,27]],
  blocks:[[9,18,12,18]],
  steps:[...L.shaft.treads.map((f):Span=>[4,7,f]),[...L.retry]],
 },ents,{zone:'ruins',secret:true,indoor:true,dark:.39,sceneryDensity:0,platformRating:8,puzzleRating:5,
  note:'Пробы мер, локальная гирька и клеть. Белая риска совпадает только в верхнем положении; нижний настил всегда принимает промах.'});
}
