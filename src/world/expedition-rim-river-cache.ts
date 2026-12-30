import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_RIVER_CACHE_ROOM,RIM_RIVER_CACHE_MASK,RIM_RIVER_CACHE_LAYOUT as L} from './river-rim-cache-route';
type Span=[number,number,number];
export function makeRimRiverCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimRiverCacheClaim',x:L.claim[0],y:L.claim[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Кора высохла на верхней полке. Здесь дети вырезали птиц, пока вода не спадала.',textTg:'Пӯсти дарахт дар рафи боло хушк шуд. Дар ин ҷо кӯдакон то паст шудани об паранда метарошиданд.',textEn:'Bark dried on the upper shelf. Children carved birds here until the water receded.'},
 ];
 return build(RIM_RIVER_CACHE_ROOM,'Нижнее гнездо под корнями',1,13,[...RIM_RIVER_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[43,23,58,27],[31,21,42,25],[23,18,30,23],[10,15,22,21],[10,6,15,14],[5,6,9,10]],
  steps:L.upperTreads.map((f):Span=>[10,15,f]),openings:roadLink?[[59,23,59,27]]:[],
 },ents,{zone:'tugai',secret:true,indoor:true,dark:.26,sceneryDensity:0,platformRating:5,puzzleRating:2,note:'Тихое гнездо за корнем: сухие уступы по слою наносов ведут к вырезанной из коры птице.'});
}
