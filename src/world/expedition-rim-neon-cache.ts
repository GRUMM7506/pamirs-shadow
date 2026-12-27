import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_NEON_CACHE_ROOM,RIM_NEON_CACHE_MASK,RIM_NEON_CACHE_LAYOUT as L} from './neon-rim-cache-route';
type Span=[number,number,number];
export function makeRimNeonCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimNeonCacheClaim',x:L.claim[0],y:L.claim[1]},
  {type:'sign',x:L.leftWindow[0],y:L.leftWindow[1],wall:true,text:'Здесь вырезали стёкла для окон над мостом.',textTg:'Дар ин ҷо барои тирезаҳои болои пул шиша мебуриданд.',textEn:'They cut glass here for the windows over the bridge.'},
  {type:'sign',x:L.bench[0],y:L.bench[1],wall:true,text:'Вывеску не выбрасывай. В темноте по ней всё ещё узнают дорогу домой.',textTg:'Лавҳаро напарто. Дар торикӣ бо он ҳанӯз роҳи хонаро меёбанд.',textEn:'Do not throw the sign away. In the dark it still helps people recognise the way home.'},
 ];
 return build(RIM_NEON_CACHE_ROOM,'Чердак стекольщика',15,1,[...RIM_NEON_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,23,26,27],[22,5,26,22],[5,5,57,10]],
  steps:L.treads.map((f):Span=>[22,26,f]),
  openings:roadLink?[[0,23,0,27]]:[],
 },ents,{zone:'city',secret:true,indoor:true,dark:.22,sceneryDensity:0,platformRating:5,puzzleRating:2,
  note:'Рабочая полка стекольщика; нижние мостки ведут обратно.'});
}
