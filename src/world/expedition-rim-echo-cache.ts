import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_ECHO_CACHE_ROOM,RIM_ECHO_CACHE_MASK,RIM_ECHO_CACHE_INNER_GATE,RIM_ECHO_CACHE_LAYOUT as L} from './echo-rim-cache-route';
type Span=[number,number,number];
export function makeRimEchoCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimEchoCacheTrial',x:L.turn[0],y:L.turn[1]},
  {type:'gate',x:L.gate[0],y:L.gate[1],w:1,h:L.gate[2]-L.gate[1]+1,flag:RIM_ECHO_CACHE_INNER_GATE,style:'stone'},
  {type:'crystal',x:L.crystal[0],y:L.crystal[1]},
  {type:'sign',x:11,y:10,wall:true,text:'На рамах остались две метки. Одна не совпадает с тенью.',textTg:'Дар чорчӯбаҳо ду нишона мондааст. Якеаш бо соя мувофиқ нест.',textEn:'Two marks remain on the frames. One does not match its shadow.'},
  {type:'sign',x:42,y:31,wall:true,text:'Здесь складывали кадры, пока плёнка не высохнет.',textTg:'Наворҳоро ин ҷо то хушк шуданашон мегузоштанд.',textEn:'The frames were stored here until the film dried.'},
 ];
 return build(RIM_ECHO_CACHE_ROOM,'Вырезанный кадр',-5,27,[...RIM_ECHO_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,6,17,10],[18,4,57,10],[48,11,51,31],[40,24,57,31]],
  steps:L.serviceTreads.map((f):Span=>[48,51,f]),
  openings:roadLink?[[0,6,0,10]]:[],
 },ents,{zone:'under',secret:true,indoor:true,dark:.27,sceneryDensity:0,platformRating:4,puzzleRating:5,
  note:'Две рамы у сухого настила; ниже — мастерская плёнки и свободная лестница назад.'});
}
