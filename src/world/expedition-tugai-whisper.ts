import {build} from './expedition-build';
import {TUGAI_WHISPER_ROOM,TUGAI_WHISPER_MASK,TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_EXIT_GATE,TUGAI_WHISPER_CAMP_GATE,TUGAI_WHISPER_LAYOUT as L} from './whisper-route';
import type {EntDef,RoomDef} from './room';
type Span=[number,number,number];
type Box=[number,number,number,number];
export function makeTugaiWhisper(reedLink=false,swampLink=false,campLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'tugaiWhisperTrial',x:L.root[0],y:L.root[1]},
 ];
 if(reedLink)ents.push({type:'gate',x:0,y:6,w:1,h:5,flag:TUGAI_WHISPER_ENTRY_GATE,style:'stone'});
 if(swampLink)ents.push({type:'gate',x:13,y:33,w:4,h:1,flag:TUGAI_WHISPER_EXIT_GATE,style:'stone'});
 if(campLink)ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:TUGAI_WHISPER_CAMP_GATE,style:'stone'});
 return build(TUGAI_WHISPER_ROOM,'Веер зимородка',14,7,[...TUGAI_WHISPER_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,5,28,10],[29,3,56,10],[33,11,49,15],[13,1,16,32]],
  blocks:[[...L.partition]],
  steps:[...L.shaftTreads.map((f):Span=>[13,16,f]),[...L.nearStep],[...L.overhead],[...L.farStep]],
  water:[[...L.water]],
  openings:[...(reedLink?[[0,6,0,10] as Box]:[]),...(swampLink?[[13,33,16,33] as Box]:[]),...(campLink?[[13,0,16,0] as Box]:[])],
 },ents,{zone:'tugai',secret:true,indoor:false,sceneryDensity:0,platformRating:5,puzzleRating:3,
 note:'Тихий корень, поперечный стебель и плетень. Под переплетением корней вода оставляет настоящий след.'});
}
