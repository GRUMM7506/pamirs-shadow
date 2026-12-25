import {build} from './expedition-build';
import {PAMIR_MAILBAG_ENTRY_GATE,PAMIR_MAILBAG_EXIT_GATE,PAMIR_MAILBAG_LAYOUT as L,PAMIR_MAILBAG_MASK,PAMIR_MAILBAG_ROOM} from './mailbag-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];
type Span=[number,number,number];
export function makePamirMailbag(boardLink=false,screeLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'anchor',x:L.ring[0],y:L.ring[1]},
  {type:'pamirMailbagTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:7,y:27,wall:true,text:'Тяжесть письма не на весах — её чувствовал тот, кто ждал.',
   textTg:'Вазни нома дар тарозу набуд — онро касе ҳис мекард, ки интизор буд.',
   textEn:'The letter\'s weight was not on the scales, but with the person waiting.'},
 ];
 if(boardLink)ents.push({type:'gate',x:L.west[0],y:L.west[1],w:1,h:5,flag:PAMIR_MAILBAG_ENTRY_GATE,style:'stone'});
 if(screeLink)ents.push({type:'gate',x:L.bottom[0],y:L.bottom[2],w:4,h:1,flag:PAMIR_MAILBAG_EXIT_GATE,style:'stone'});
 return build(PAMIR_MAILBAG_ROOM,'Посылка без веса',21,-2,[...PAMIR_MAILBAG_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,5,24,10],[10,5,14,27],[5,22,26,27],[27,19,42,31],[43,20,55,26],[43,28,46,32]],
  blocks:[[32,18,34,21]],
  steps:[...L.upperShaft.treads.slice(0,-1).map((f):Span=>[10,14,f]),[...L.leftRecovery],[...L.rightRecovery],[43,46,32]],
  openings:[...(boardLink?[[0,6,0,10] as Box]:[]),...(screeLink?[[43,33,46,33] as Box]:[])],
 },ents,{zone:'pamir',secret:true,indoor:true,dark:.32,sceneryDensity:0,platformRating:8,puzzleRating:3,
 note:'Настоящая Нить под почтовым блоком. В полёте освободить кольцо, поймать выдвинутый настил и прочесть мокрую бирку.'});
}
