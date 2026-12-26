import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_RIVER_ROAD_ROOM,RIM_RIVER_ROAD_MASK,RIM_RIVER_ROAD_LAYOUT as L} from './river-rim-road-route';
import {RIM_RIVER_END_GATE,RIM_RIVER_END_LAYOUT as E} from './river-rim-end-route';
import {RIM_RIVER_CACHE_GATE,RIM_RIVER_CACHE_LAYOUT as C} from './river-rim-cache-route';
type Span=[number,number,number];
export function makeRimRiverRoad(moorLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimRiverRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'current',x:L.current[0],y:L.current[1],w:L.current[2],h:L.current[3],flow:L.flow,readable:true},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'После разлива сухой настил оставляли открытым. У первой опоры под корнями можно перевести дыхание.',textTg:'Пас аз обхезӣ гузаргоҳи хушкро боз мемонданд. Зери решаҳо назди такягоҳи аввал нафас гирифтан мумкин аст.',textEn:'After the flood they kept the dry deck open. Beneath the roots at the first piling you can catch your breath.'},
 ];
 if(endLink)ents.push({type:'gate',x:E.road[0],y:E.road[2],w:4,h:1,flag:RIM_RIVER_END_GATE,style:'bars'});
 if(cacheLink)ents.push({type:'gate',x:C.road[0],y:C.road[1],w:1,h:5,flag:RIM_RIVER_CACHE_GATE,style:'stone'},{type:'current',x:C.current[0],y:C.current[1],w:C.current[2],h:C.current[3],flow:C.flow,readable:true},{type:'rimRiverCacheSeam',x:C.control[0],y:C.control[1]});
 return build(RIM_RIVER_ROAD_ROOM,'Навес над старицей',3,14,[...RIM_RIVER_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[6,29,19,32],[13,25,16,32],[12,21,19,24],[8,11,11,32],[8,5,55,10],
   [20,27,48,32],[20,21,23,26],[29,21,33,26],[39,21,48,26],[49,21,56,24],[50,11,53,24],[54,19,56,21],...(endLink?[[43,1,46,4] as [number,number,number,number]]:[]),...(cacheLink?[[1,6,7,10],[1,11,7,19]] as [number,number,number,number][]:[])],
  blocks:[[54,22,56,22],...(cacheLink?[[...C.root] as [number,number,number,number]]:[])],
  steps:[...L.entryTreads.map((f):Span=>[13,16,f]),...L.serviceTreads.map((f):Span=>[8,11,f]),...L.ladderTreads.map((f):Span=>[50,53,f]),...(endLink?E.roadTreads.map((f):Span=>[43,46,f]):[]),...(cacheLink?[[...C.airShelf] as Span]:[])],
  water:[[...L.water],...(cacheLink?[[...C.water] as [number,number,number,number]]:[])],openings:[...(moorLink?[[13,33,16,33] as [number,number,number,number]]:[]),...(endLink?[[43,0,46,0] as [number,number,number,number]]:[]),...(cacheLink?[[0,6,0,10] as [number,number,number,number]]:[])],
 },ents,{zone:'tugai',indoor:false,dark:.08,sceneryDensity:0,platformRating:7,puzzleRating:2,note:'Следы брода под корнями, воздушный карман между опорами и сухая лестница над вторым берегом.'});
}
