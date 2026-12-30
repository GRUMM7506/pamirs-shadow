import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_ECHO_END_ROOM,RIM_ECHO_END_MASK,RIM_ECHO_END_LAYOUT as L} from './echo-rim-end-route';
type Span=[number,number,number];
export function makeRimEchoEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimEchoEndTrial',x:L.control[0],y:L.control[1]},
  ...L.rings.map(([x,y]):EntDef=>({type:'anchor',x,y})),
  {type:'sign',x:15,y:30,wall:true,text:'Начать дубль можно у хлопушки. Нижняя полка остаётся свободной.',textTg:'Наворро назди тахтаи наворбардорӣ оғоз кардан мумкин аст. Рафи поён озод мемонад.',textEn:'Start a take at the clapperboard. The lower ledge remains clear.'},
 ];
 return build(RIM_ECHO_END_ROOM,'Край незаконченной сцены',-7,28,[...RIM_ECHO_END_MASK],{
  piers:[[1,88,1]],sealBoundaries:true,
  shafts:[[7,5,25,13],[13,1,16,4],[8,14,11,30],[4,18,87,30],[40,31,48,48],[34,31,37,48],[53,31,56,48],[31,34,58,48]],
  steps:[...L.entryTreads.map((f):Span=>[13,16,f]),...L.serviceTreads.map((f):Span=>[8,11,f]),
   ...L.recoveryTreads.flatMap((f):Span[]=>[[34,37,f],[53,56,f]])],
  openings:roadLink?[[13,0,16,0]]:[],
 },ents,{zone:'under',indoor:true,dark:.22,sceneryDensity:0,platformRating:8,puzzleRating:2,
  note:'Сцена для добровольного дубля. Два крепких кольца над провалом и сухая страховочная полка под ним.'});
}
