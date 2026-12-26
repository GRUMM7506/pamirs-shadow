import {build} from './expedition-build';
import {RIM_MIRROR_ROAD_LAYOUT as L,RIM_MIRROR_ROAD_MASK,RIM_MIRROR_ROAD_ROOM} from './mirror-road-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimMirrorRoad(chimeLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimMirrorRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'current',x:L.current[0],y:L.current[1],w:L.current[2],h:L.current[3],flow:L.flow,period:L.period,readable:true},
  {type:'sign',x:35,y:14,wall:true,text:'На сухой полке оставляли одежду. Блики под водой показывали карман воздуха, но не берег.',
   textTg:'Дар тоқчаи хушк либосро мегузоштанд. Ҷило дар об ҷои ҳаворо нишон медод, на соҳил.',
   textEn:'Clothes were left on the dry shelf. Glints beneath the water marked air, not a shore.'},
 ];
 return build(RIM_MIRROR_ROAD_ROOM,'Излом холодной струи',-17,-25,[...RIM_MIRROR_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[13,7,17,32],[6,6,12,10],[18,6,47,14],[48,8,52,14],[53,10,56,20],[18,19,23,24],
   [21,25,48,32],[30,19,36,24],[37,22,48,24],[47,17,52,20],[47,21,48,21]],
  steps:[...L.shaftTreads.map((f):Span=>[13,17,f]),...L.returnTreads.map((f):Span=>[53,56,f])],
  blocks:[[30,24,33,24]],water:[[...L.water]],openings:chimeLink?[[13,33,16,33]]:[],
 },ents,{zone:'lake',indoor:true,dark:.35,sceneryDensity:0,platformRating:8,puzzleRating:2,
 note:'Блики ведут под свод, к карману воздуха. Обратная струя помогает выпрыгнуть на сухой уступ.'});
}
