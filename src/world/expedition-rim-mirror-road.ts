import {build} from './expedition-build';
import {RIM_MIRROR_ROAD_LAYOUT as L,RIM_MIRROR_ROAD_MASK,RIM_MIRROR_ROAD_ROOM} from './mirror-road-route';
import {RIM_MIRROR_END_GATE,RIM_MIRROR_END_LAYOUT as E} from './mirror-end-route';
import {RIM_MIRROR_CACHE_GATE} from './mirror-cache-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimMirrorRoad(chimeLink=false,lensLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimMirrorRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'current',x:L.current[0],y:L.current[1],w:L.current[2],h:L.current[3],flow:L.flow,period:L.period,readable:true},
  {type:'sign',x:35,y:14,wall:true,text:'На сухой полке оставляли одежду. Блики под водой показывали карман воздуха, но не берег.',
   textTg:'Дар тоқчаи хушк либосро мегузоштанд. Ҷило дар об ҷои ҳаворо нишон медод, на соҳил.',
   textEn:'Clothes were left on the dry shelf. Glints beneath the water marked air, not a shore.'},
 ];
 if(lensLink)ents.push({type:'gate',x:43,y:0,w:4,h:1,flag:RIM_MIRROR_END_GATE,style:'stone'});
 if(cacheLink)ents.push({type:'gate',x:0,y:6,w:1,h:5,flag:RIM_MIRROR_CACHE_GATE,style:'stone'});
 return build(RIM_MIRROR_ROAD_ROOM,'Излом холодной струи',-17,-25,[...RIM_MIRROR_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[13,7,17,32],[6,6,12,10],[18,6,47,14],[48,8,52,14],[53,10,56,20],[18,19,23,24],
   [21,25,48,32],[30,19,36,24],[37,22,48,24],[47,17,52,20],[47,21,48,21],...(cacheLink?[[1,6,5,10] as [number,number,number,number]]:[]),...(lensLink?[[43,1,46,5] as [number,number,number,number]]:[])],
  steps:[...L.shaftTreads.map((f):Span=>[13,17,f]),...L.returnTreads.map((f):Span=>[53,56,f]),...(lensLink?E.roadTreads.map((f):Span=>[43,46,f]):[])],
  blocks:[[30,24,33,24]],water:[[...L.water]],openings:[...(cacheLink?[[0,6,0,10] as [number,number,number,number]]:[]),...(chimeLink?[[13,33,16,33] as [number,number,number,number]]:[]),...(lensLink?[[43,0,46,0] as [number,number,number,number]]:[])],
 },ents,{zone:'lake',indoor:true,dark:.35,sceneryDensity:0,platformRating:8,puzzleRating:2,
 note:'Блики ведут под свод, к карману воздуха. Обратная струя помогает выпрыгнуть на сухой уступ.'});
}
