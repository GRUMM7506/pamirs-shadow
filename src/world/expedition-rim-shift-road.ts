import {build} from './expedition-build';
import {RIM_SHIFT_ROAD_LAYOUT as L,RIM_SHIFT_ROAD_MASK,RIM_SHIFT_ROAD_ROOM} from './shift-rim-road-route';
import type {RoomDef,EntDef} from './room';
import {RIM_SHIFT_END_GATE,RIM_SHIFT_END_LAYOUT as E} from './shift-rim-end-route';
import {RIM_SHIFT_CACHE_GATE,RIM_SHIFT_CACHE_LAYOUT as C} from './shift-rim-cache-route';
type Span=[number,number,number];
export function makeRimShiftRoad(toolsLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimShiftRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'crystal',x:L.crystal[0],y:L.crystal[1]},
  {type:'sign',x:L.rest[0],y:L.rest[1],wall:true,
   text:'Каски оставляли на полке, чтобы узнать смену. Под сгнившей балкой сделали аварийный ход.',
   textTg:'Кулоҳҳоро дар раф мемонданд, то навбатро шиносанд. Зери болори пӯсида роҳи эҳтиётӣ сохтаанд.',
   textEn:'Helmets on the shelf marked each shift. An emergency path runs under the rotten beam.'},
 ];
 if(endLink)ents.push({type:'gate',x:E.road[0],y:E.road[2],w:4,h:1,flag:RIM_SHIFT_END_GATE,style:'stone'});
 if(cacheLink)ents.push({type:'gate',x:C.road[0],y:C.road[2],w:4,h:1,flag:RIM_SHIFT_CACHE_GATE,style:'stone'},{type:'rimShiftCacheSeam',x:C.control[0],y:C.control[1]});
 return build(RIM_SHIFT_ROAD_ROOM,'Мост пустых касок',-26,30,[...RIM_SHIFT_ROAD_MASK],{
  piers:[[1,88,1]],sealBoundaries:true,
  shafts:[[31,6,63,10],[60,6,83,12],[48,11,51,22],[7,19,58,30],...(cacheLink?[[76,13,79,13] as [number,number,number,number],[73,14,79,15] as [number,number,number,number]]:[]),...(endLink?[[13,31,16,32] as [number,number,number,number]]:[]),...(toolsLink?[[43,1,46,5] as [number,number,number,number],[43,6,46,7] as [number,number,number,number]]:[])],
  steps:[...(cacheLink?[[...C.roadDrop] as Span,[...C.beam] as Span]:[]),...(endLink?[[...E.roadTread] as Span]:[]),...L.retryLocal.map((s):Span=>[...s]),...L.shaftTreads.map((f):Span=>[L.shaft[0],L.shaft[1],f]),...L.retryTreads.map((f):Span=>[L.retry[0],L.retry[1],f]),...(toolsLink?L.roofTreads.map((f):Span=>[43,46,f]):[])],
  blocks:[[L.launch[0],L.launch[2],L.launch[1],L.launch[2]],[L.ledge[0],L.ledge[2],L.ledge[1],L.ledge[2]]],
  openings:[...(toolsLink?[[43,0,46,0] as [number,number,number,number]]:[]),...(endLink?[[13,33,16,33] as [number,number,number,number]]:[]),...(cacheLink?[[73,16,76,16] as [number,number,number,number]]:[])],
 },ents,{zone:'caves',indoor:true,dark:.42,sceneryDensity:0,platformRating:8,puzzleRating:2,
 note:'Две прочные балки, следы гнилых креплений и нижний сухой аварийный ход.'});
}
