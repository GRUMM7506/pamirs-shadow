import {build} from './expedition-build';
import {UNDER_NEGATIVE_ENTRY_GATE,UNDER_NEGATIVE_EXIT_GATE,UNDER_NEGATIVE_LAYOUT as L,UNDER_NEGATIVE_MASK,UNDER_NEGATIVE_ROOM} from './negative-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeUnderNegative(airLink=false,frameLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'underNegativeTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:15,y:27,wall:true,text:'Кадры из нижней смены держали отдельно, пока бумага не просохнет.',
   textTg:'Кадрҳои басти поёнро то хушк шудани коғаз ҷудо нигоҳ медоштанд.',
   textEn:'The lower shift’s frames stayed apart until the paper dried.'},
 ];
 if(airLink)ents.push({type:'gate',x:L.west[0],y:L.west[1],w:1,h:5,flag:UNDER_NEGATIVE_ENTRY_GATE,style:'stone'});
 if(frameLink)ents.push({type:'gate',x:L.east[0],y:L.east[1],w:1,h:5,flag:UNDER_NEGATIVE_EXIT_GATE,style:'stone'});
 return build(UNDER_NEGATIVE_ROOM,'Негатив смены',-13,22,[...UNDER_NEGATIVE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,23,17,27],[8,6,12,27],[4,6,23,10],[24,5,32,15],[33,5,58,10]],
  steps:[
   ...L.shaft.treads.slice(0,-1).map((f):Span=>[8,12,f]),
   ...L.retry.map((s):Span=>[...s]),
  ],
  openings:[...(airLink?[[0,23,0,27] as Box]:[]),...(frameLink?[[59,6,59,10] as Box]:[])],
 },ents,{zone:'caves',secret:true,indoor:true,dark:.48,sceneryDensity:.012,platformRating:8,puzzleRating:4,
 note:'Сухая страховка под проявляющимся настилом. Закрыть свет, дождаться обратной капли и пройти по настоящему негативу.'});
}
