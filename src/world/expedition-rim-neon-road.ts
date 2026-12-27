import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_NEON_ROAD_ROOM,RIM_NEON_ROAD_MASK,RIM_NEON_ROAD_LAYOUT as L} from './neon-rim-road-route';
import {RIM_NEON_END_GATE} from './neon-rim-end-route';
import {RIM_NEON_CACHE_GATE,RIM_NEON_CACHE_LAYOUT as C} from './neon-rim-cache-route';
type Span=[number,number,number];
type Box=[number,number,number,number];
export function makeRimNeonRoad(callLink=false,endLink=false,cacheLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimNeonRoadTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:17,y:26,wall:true,text:'Полотна показывают ветер, но опорой служит только карниз. Внизу остался сухой жёлоб.',textTg:'Порчаҳо самти бодро нишон медиҳанд, аммо танҳо канори бом такягоҳ аст. Дар поён ҷӯяки хушк мондааст.',textEn:'The cloths show the wind; only the cornice bears weight. A dry gutter remains below.'},
 ];
 if(endLink)ents.push({type:'gate',flag:RIM_NEON_END_GATE,x:59,y:40,w:1,h:5,style:'bars'});
 if(cacheLink)ents.push({type:'rimNeonCacheSeam',x:C.control[0],y:C.control[1]},{type:'gate',x:C.road[0],y:C.road[1],w:1,h:C.road[2]-C.road[1]+1,flag:RIM_NEON_CACHE_GATE,style:'stone'});
 return build(RIM_NEON_ROAD_ROOM,'Мост полотняных теней',14,2,[...RIM_NEON_ROAD_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,5,28,10],[6,11,9,32],[4,20,24,26],[25,18,34,32],[35,18,49,21],[50,18,53,44],[4,28,49,32],[31,39,58,44]],
  blocks:[[...L.beam] as Box,...L.beamStruts.map((b):Box=>[...b])],
  steps:[...L.serviceTreads.map((f):Span=>[6,9,f]),...L.farTreads.map((f):Span=>[50,53,f]),...(cacheLink?[[...C.high] as Span]:[])],
  openings:[...(callLink?[[0,6,0,10] as Box]:[]),...(endLink?[[59,40,59,44] as Box]:[]),...(cacheLink?[[29,6,29,10] as Box]:[])],
 },ents,{zone:'city',indoor:false,dark:.17,wind:L.windStrength,sceneryDensity:0,platformRating:8,puzzleRating:1,
  note:'Полотна между кабельными стойками показывают ветер. Настоящий карниз и сухой жёлоб страхуют прыжок.'});
}
