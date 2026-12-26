import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_COURT_ROAD_ROOM,RIM_COURT_ROAD_MASK,RIM_COURT_ROAD_LAYOUT as L} from './court-rim-road-route';
import {RIM_COURT_END_GATE,RIM_COURT_END_LAYOUT as E} from './court-rim-end-route';
import {RIM_COURT_CACHE_GATE,RIM_COURT_CACHE_LAYOUT as C} from './court-rim-cache-route';
type Span=[number,number,number];
export function makeRimCourtRoad(watchLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'anchor',x:L.first[0],y:L.first[1]},
  {type:'anchor',x:L.second[0],y:L.second[1]},
  {type:'rimCourtRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Снаружи видно сад, где сменщики встречали рассвет. Узкие бойницы — не тропа.',textTg:'Аз берун боғе намоён аст, ки навбатдорон дар он субҳро пешвоз мегирифтанд. Рахнаҳои танг роҳ нестанд.',textEn:'Outside lies the garden where the watch greeted dawn. The narrow embrasures are not a path.'},
 ];
 if(endLink)ents.push({type:'gate',x:E.road[0],y:E.road[2],w:4,h:1,flag:RIM_COURT_END_GATE,style:'bars'});
 if(cacheLink)ents.push({type:'anchor',x:C.ring[0],y:C.ring[1]},{type:'crystal',x:C.crystal[0],y:C.crystal[1]},{type:'gate',x:C.road[0],y:C.road[1],w:1,h:5,flag:RIM_COURT_CACHE_GATE,style:'stone'},{type:'rimCourtCacheSeam',x:C.control[0],y:C.control[1]});
 return build(RIM_COURT_ROAD_ROOM,'Внешний излом стены',-7,1,[...RIM_COURT_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[8,29,21,32],[13,28,16,32],[13,24,20,27],[21,20,26,32],
   [27,14,34,23],[27,25,34,32],[25,14,26,19],[19,14,24,17],
   [35,20,37,32],[10,11,12,32],[8,5,51,10],...(endLink?[[43,1,46,4] as [number,number,number,number]]:[]),...(cacheLink?[[...C.cove] as [number,number,number,number]]:[])],
  steps:[...L.entryTreads.map((f):Span=>[13,16,f]),...L.retryFirst.map((s):Span=>[...s]),...L.retrySecond.map((s):Span=>[...s]),...L.serviceTreads.map((f):Span=>[10,12,f]),...(endLink?[[...E.roadTop] as Span,...E.roadTreads.map((s):Span=>[...s])]:[]),...(cacheLink?[[...C.shelf] as Span]:[])],
  openings:[...(watchLink?[[13,33,16,33] as [number,number,number,number]]:[]),...(endLink?[[43,0,46,0] as [number,number,number,number]]:[]),...(cacheLink?[[0,6,0,10] as [number,number,number,number]]:[])],
 },ents,{zone:'hisor',indoor:false,sceneryDensity:0,platformRating:6,puzzleRating:2,note:'Две настоящие серьги над наружным изломом; широкая полка позволяет развернуться. Сухая служебная лестница ведёт обратно.'});
}
