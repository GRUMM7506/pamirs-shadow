import {build} from './expedition-build';
import {FANN_GLASS_ENTRY_GATE,FANN_GLASS_EXIT_GATE,FANN_GLASS_LAYOUT as L,FANN_GLASS_MASK,FANN_GLASS_ROOM} from './glass-route';
import type {EntDef,RoomDef} from './room';
type Span=[number,number,number];
type Box=[number,number,number,number];
export function makeFannGlass(poolLink=false,glowLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'fannGlassTrial',x:L.read[0],y:L.read[1]},
  {type:'sign',x:37,y:10,wall:true,text:'Мокрые листы сушили наверху: на них проступал след каждого крыла.',textTg:'Варақҳои тарро боло хушк мекарданд: нақши ҳар бол дар онҳо мемонд.',textEn:'Wet sheets dried above; every wing left a trace on them.'},
 ];
 if(poolLink)ents.push({type:'gate',x:L.roof[0],y:L.roof[2],w:4,h:1,flag:FANN_GLASS_ENTRY_GATE,style:'stone'});
 if(glowLink)ents.push({type:'gate',x:L.bottom[0],y:L.bottom[2],w:4,h:1,flag:FANN_GLASS_EXIT_GATE,style:'stone'});
 return build(FANN_GLASS_ROOM,'Потолок из воды',-6,12,[...FANN_GLASS_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[
   [34,5,42,10],[43,1,46,10],[47,5,52,10],[53,5,56,28],
   [7,18,12,21],[13,18,16,32],[17,18,52,21],
   [26,22,32,28],[33,26,33,28],
   [34,26,41,32],[42,22,45,32],[46,22,51,24],[46,26,46,32],[47,26,51,28],[52,22,53,28],
  ],
  steps:[
   ...L.roofTreads.map((f):Span=>[43,46,f]),
   ...L.rightTreads.map((f):Span=>[53,56,f]),
   ...L.leftTreads.map((f):Span=>[13,16,f]),
   [26,32,22],[27,29,25],[27,29,27],[42,53,22],
  ],
  water:[[...L.poolWater]],
  openings:[...(poolLink?[[43,0,46,0] as Box]:[]),...(glowLink?[[13,33,16,33] as Box]:[])],
 },ents,{zone:'caves',indoor:true,dark:.46,secret:true,sceneryDensity:.018,platformRating:7,puzzleRating:3,
 note:'Переждать низкий выступ, вынырнуть и сохранить второй толчок до открытой воды; поднять отпечаток крыла.'});
}
