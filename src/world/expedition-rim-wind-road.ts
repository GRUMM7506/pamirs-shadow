import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_WIND_ROAD_ROOM,RIM_WIND_ROAD_MASK,RIM_WIND_ROAD_LAYOUT as L} from './wind-rim-road-route';
import {RIM_WIND_END_GATE,RIM_WIND_END_LAYOUT as E} from './wind-rim-end-route';
import {RIM_WIND_CACHE_GATE,RIM_WIND_CACHE_LAYOUT as C} from './wind-rim-cache-route';
type Span=[number,number,number];
export function makeRimWindRoad(trackLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'anchor',x:L.first[0],y:L.first[1]},
  {type:'anchor',x:L.second[0],y:L.second[1]},
  {type:'rimWindRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,
   text:'Связку оставляли под навесом. У дальней скобы слышен другой ветер.',
   textTg:'Бандро зери айвон мемонданд. Назди чангаки дур боди дигар шунида мешавад.',
   textEn:'The rope was left beneath the shelter. A different wind blows by the farther brace.'},
  {type:'sign',x:L.rest[0],y:L.rest[1],wall:true,
   text:'Нижней тропой возвращались те, кто ждал, пока ветер утихнет.',
   textTg:'Бо роҳи поён онҳое бармегаштанд, ки ором шудани бодро интизор буданд.',
   textEn:'Those waiting for the wind to quiet returned by the lower path.'},
 ];
 if(endLink)ents.push({type:'gate',x:E.road[0],y:E.road[1],w:1,h:5,flag:RIM_WIND_END_GATE,style:'stone'});
 if(cacheLink)ents.push({type:'anchor',x:C.ring[0],y:C.ring[1]},{type:'gate',x:C.road[0],y:C.road[2],w:4,h:1,flag:RIM_WIND_CACHE_GATE,style:'stone'},{type:'rimWindCacheSeam',x:C.control[0],y:C.control[1]});
 return build(RIM_WIND_ROAD_ROOM,'Две серьги под ветром',37,-5,[...RIM_WIND_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,5,18,10],[11,11,14,23],[9,20,17,23],
   [18,16,23,28],[24,15,29,20],[24,22,29,28],[30,13,35,28],
   [36,12,43,17],[36,19,43,28],[39,4,55,10],[44,11,47,27],[48,23,56,27],...(endLink?[[57,23,58,27] as [number,number,number,number]]:[]),...(cacheLink?[[...C.cove] as [number,number,number,number]]:[])],
  steps:[...L.leftTreads.map((f):Span=>[L.leftShaft[0],L.leftShaft[1],f]),
   ...L.rightTreads.map((f):Span=>[L.rightShaft[0],L.rightShaft[1],f]),...L.retryLocal.map((s):Span=>[...s]),...(cacheLink?[[...C.roadTread] as Span,[...C.shelf] as Span]:[])],
  openings:[...(trackLink?[[0,6,0,10] as [number,number,number,number]]:[]),...(endLink?[[59,23,59,27] as [number,number,number,number]]:[]),...(cacheLink?[[C.road[0],C.road[2],C.road[1],C.road[2]] as [number,number,number,number]]:[])],
 },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:8,puzzleRating:2,
 note:'Нижнее кольцо в затишье, карман для передышки, верхнее вслед за порывом; сухой ловчий настил.'});
}
