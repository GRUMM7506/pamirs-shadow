import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_ECHO_ROAD_ROOM,RIM_ECHO_ROAD_MASK,RIM_ECHO_ROAD_LAYOUT as L} from './echo-rim-road-route';
import {RIM_ECHO_END_GATE,RIM_ECHO_END_LAYOUT as E} from './echo-rim-end-route';
import {RIM_ECHO_CACHE_GATE,RIM_ECHO_CACHE_LAYOUT as C} from './echo-rim-cache-route';
type Span=[number,number,number];
export function makeRimEchoRoad(cutLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimEchoRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'anchor',x:L.ring[0],y:L.ring[1]},
  {type:'sign',x:19,y:10,wall:true,text:'Цельный край рамы держится на перекладине. Пустая рама дрожит, когда на неё падает свет.',textTg:'Канори яклухти чорчӯба ба сутунча такя мекунад. Чорчӯбаи холӣ дар рӯшноӣ меларзад.',textEn:'The intact frame edge rests on the crossbeam. The empty frame trembles when light falls on it.'},
 ];
 if(endLink)ents.push({type:'gate',x:E.road[0],y:E.road[2],w:4,h:1,flag:RIM_ECHO_END_GATE,style:'bars'});
 if(cacheLink)ents.push({type:'gate',x:C.road[0],y:C.road[1],w:1,h:C.road[2]-C.road[1]+1,flag:RIM_ECHO_CACHE_GATE,style:'stone'},{type:'rimEchoCacheSeam',x:C.controlRoad[0],y:C.controlRoad[1]});
 const d=build(RIM_ECHO_ROAD_ROOM,'Галерея немых кадров',-7,26,[...RIM_ECHO_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[5,5,23,10],[13,1,16,4],[24,3,34,32],[35,5,54,12],[8,20,54,32],[8,11,11,32],[51,13,54,32],[55,23,58,27]],
  steps:[...L.entryTreads.map((f):Span=>[13,16,f]),...L.serviceTreads.map((f):Span=>[8,11,f]),...L.farTreads.map((f):Span=>[51,54,f])],
  openings:[...(cutLink?[[13,0,16,0] as [number,number,number,number]]:[]),...(endLink?[[13,33,16,33] as [number,number,number,number]]:[]),...(cacheLink?[[59,23,59,27] as [number,number,number,number]]:[])],
 },ents,{zone:'under',indoor:true,dark:.28,sceneryDensity:0,platformRating:8,puzzleRating:2,
  note:'Цельный кадр держит крюк, пустой мерцает. Нижняя съёмочная полка и сухая служебная лестница ведут назад.'});
 // This exact external threshold is a walkable one-way deck; a deliberate
 // drop, not an incidental walk across the old catch floor, enters the scene.
 if(endLink){const [l,r,y]=E.roadLip,row=d.rows[y]!;d.rows[y]=row.slice(0,l)+'='.repeat(r-l+1)+row.slice(r+1);}
 return d;
}
