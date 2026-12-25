import {build} from './expedition-build';
import {RUINS_PALM_ENTRY_GATE,RUINS_PALM_EXIT_GATE,RUINS_PALM_LAYOUT as L,RUINS_PALM_MASK,RUINS_PALM_ROOM} from './palm-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];type Span=[number,number,number];
export function makeRuinsPalm(shrineLink=false,hallLink=false):RoomDef{
 const [ex,et,eb]=L.east,[bl,br,b]=L.bottom,openings:Box[]=[];
 const ents:EntDef[]=[
   {type:'start',x:L.start[0],y:L.start[1]},
   {type:'ruinsPalmTrial',x:L.stance[0],y:L.stance[1]},
 ];
 if(shrineLink){openings.push([ex,et,ex,eb]);ents.push({type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:RUINS_PALM_ENTRY_GATE,style:'stone'});}
 if(hallLink){openings.push([bl,b,br,b]);ents.push({type:'gate',x:bl,y:b,w:br-bl+1,h:1,flag:RUINS_PALM_EXIT_GATE,style:'stone'});}
 return build(RUINS_PALM_ROOM,'Ладонь под охрой',-19,2,[...RUINS_PALM_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,openings,
  shafts:[[6,3,53,10],[37,11,43,27],[31,18,58,27],...(hallLink?[[13,12,16,15] as Box]:[])],
  blocks:[[...L.baffle]],
  steps:[...L.shaft.treads.map((f):Span=>[37,43,f]),...(hallLink?L.exitSteps.map((a):Span=>[...a]):[])],
 },ents,{zone:'ruins',secret:true,indoor:true,dark:.43,sceneryDensity:0,platformRating:2,puzzleRating:4,
  note:'Стационарный огонь, настоящий заслон и край чаши. Старый эскиз виден только с правильной тенью.'});
}
