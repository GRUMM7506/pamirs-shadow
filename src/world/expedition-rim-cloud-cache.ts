import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_CLOUD_CACHE_ROOM,RIM_CLOUD_CACHE_MASK,RIM_CLOUD_CACHE_LAYOUT as L} from './cloud-rim-cache-route';
export function makeRimCloudCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimCloudCacheTrial',x:L.belt[0],y:L.belt[1]},
 ];
 return build(RIM_CLOUD_CACHE_ROOM,'Полка с выцветшим поясом',-27,-25,[...RIM_CLOUD_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[48,23,58,27],[45,23,47,32],[40,19,44,32],[32,20,39,28],[32,31,58,32],[50,23,53,32],[23,21,31,26],[15,18,22,23],[9,9,14,20],[5,6,8,10]],blocks:[[45,23,49,23]],steps:[[50,53,31],[50,53,28],[9,14,18],[9,14,15],[9,14,12]],openings:roadLink?[[59,23,59,27]]:[],
 },ents,{zone:'asht',secret:true,indoor:true,dark:.12,sceneryDensity:0,platformRating:8,puzzleRating:2,note:'Выцветший пояс свисает под каменной губой. Нижняя полка страхует промах; старое хранилище шерсти выше.'});
}
