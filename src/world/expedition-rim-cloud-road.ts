import {RIM_CLOUD_CACHE_GATE,RIM_CLOUD_CACHE_LAYOUT as C} from './cloud-rim-cache-route';
import {RIM_CLOUD_END_GATE,RIM_CLOUD_END_LAYOUT as E} from './cloud-rim-end-route';
import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_CLOUD_ROAD_ROOM,RIM_CLOUD_ROAD_MASK,RIM_CLOUD_ROAD_LAYOUT as L} from './cloud-rim-road-route';
export function makeRimCloudRoad(cloudLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimCloudRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:20,y:24,wall:true,text:'Ветер поднимает шерстяную ленту у тёплой щели. Снизу оставили широкую полку.',textTg:'Дар назди шикофи гарм бод тасмаи пашминро боло мебардорад. Поён рафи васеъ мондааст.',textEn:'The wind lifts the woollen ribbon by the warm cleft. A wide shelf remains below.'},
 ];
 if(cacheLink)ents.push({type:'gate',x:C.road[0],y:C.road[1],w:1,h:5,flag:RIM_CLOUD_CACHE_GATE,style:'bars'},{type:'rimCloudCacheSeam',x:C.control[0],y:C.control[1]});
 if(endLink)ents.push({type:'gate',x:E.road[0],y:E.road[2],w:4,h:1,flag:RIM_CLOUD_END_GATE,style:'bars'});
 return build(RIM_CLOUD_ROAD_ROOM,'Тёплая трещина над выпасом',-26,-24,[...RIM_CLOUD_ROAD_MASK],{
  piers:[[1,88,1]],sealBoundaries:true,shafts:[[4,22,55,30],[25,19,29,24],[30,13,35,30],[36,13,49,17],[50,11,55,15],[56,8,59,12],[60,5,88,10],[31,5,55,10],[43,31,46,32],...(endLink?[[73,1,76,4] as [number,number,number,number]]:[])],
  blocks:[[17,25,27,26]],steps:[[11,14,28],[14,16,26],[...L.retryTread],[43,46,31],[50,55,11],...(endLink?E.roadTreads.map((f):[number,number,number]=>[73,76,f]):[])],
  openings:[...(cloudLink?[[43,33,46,33] as [number,number,number,number]]:[]),...(endLink?[[73,0,76,0] as [number,number,number,number]]:[]),...(cacheLink?[[30,6,30,10] as [number,number,number,number]]:[])],
 },ents,{zone:'asht',indoor:false,dark:.07,sceneryDensity:0,platformRating:8,puzzleRating:2,note:'Восходящий тёплый поток натягивает верхнюю ленту; после точного второго прыжка открывается путь на сухой настил. Нижняя полка страхует промах.'});
}
