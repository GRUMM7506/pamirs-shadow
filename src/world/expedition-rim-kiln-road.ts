import {build} from './expedition-build';
import {RIM_KILN_ROAD_LAYOUT as L,RIM_KILN_ROAD_MASK,RIM_KILN_ROAD_ROOM} from './kiln-rim-road-route';
import {RIM_KILN_END_GATE,RIM_KILN_END_LAYOUT as E} from './kiln-rim-end-route';
import {RIM_KILN_CACHE_GATE} from './kiln-rim-cache-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimKilnRoad(kilnLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimKilnRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'crystal',x:L.crystal[0],y:L.crystal[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,
   text:'Печной мастер следил за дымом. Гладкое место очищали, а вытяжные швы оставляли открытыми.',
   textTg:'Устои кӯра ба дуд нигоҳ мекард. Ҷои ҳамворро тоза мекарданд, дарзҳои ҳавокашро кушода мемонданд.',
   textEn:'The kiln keeper watched the smoke. Smooth stone was cleaned, but the vent seams were left open.'},
 ];
 if(cacheLink)ents.push({type:'gate',x:0,y:6,w:1,h:5,flag:RIM_KILN_CACHE_GATE,style:'stone'});
 if(endLink)ents.push({type:'gate',x:43,y:0,w:4,h:1,flag:RIM_KILN_END_GATE,style:'stone'});
 return build(RIM_KILN_ROAD_ROOM,'Швы обожжённого свода',-36,-12,[...RIM_KILN_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[6,6,12,10],[13,7,17,32],[18,6,42,10],[18,22,32,26],[...L.shaft1],[38,16,43,20],[...L.shaft2],[49,10,53,14],[54,10,57,30],[18,28,53,30],...(cacheLink?[[1,6,5,10] as [number,number,number,number]]:[]),...(endLink?[[43,1,46,8],[43,9,43,10]] as [number,number,number,number][]:[])],
  steps:[[...L.retry1],[...L.retry2],...L.westTreads.map((f):Span=>[13,17,f]),...L.eastTreads.map((f):Span=>[54,57,f]),...(endLink?E.roadTreads.map((f):Span=>[43,46,f]):[])],
  openings:[...(cacheLink?[[0,6,0,10] as [number,number,number,number]]:[]),...(kilnLink?[[13,33,16,33] as [number,number,number,number]]:[]),...(endLink?[[43,0,46,0] as [number,number,number,number]]:[])],
 },ents,{zone:'ruins',indoor:true,dark:.34,sceneryDensity:0,platformRating:6,puzzleRating:2,
 note:'Два вытяжных шва и сухие страховочные полки. Тягу читают по дыму.'});
}
