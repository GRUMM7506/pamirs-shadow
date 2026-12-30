import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_COURT_CACHE_ROOM,RIM_COURT_CACHE_MASK,RIM_COURT_CACHE_LAYOUT as L} from './court-rim-cache-route';
type Span=[number,number,number];
export function makeRimCourtCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimCourtCacheClaim',x:L.claim[0],y:L.claim[1]},
  {type:'sign',x:L.note[0],y:L.note[1],wall:true,text:'Мастер расписался за медные заклёпки. Стык укрепили снаружи, не заделывая путь сменщикам.',textTg:'Усто барои парчинҳои мисӣ имзо гузошт. Дарзро аз берун мустаҳкам карданд, роҳро барои навбатдорон набастанд.',textEn:'The mason signed for the copper rivets. The joint was braced outside without closing the watchkeepers’ route.'},
 ];
 return build(RIM_COURT_CACHE_ROOM,'Стык с медной заклёпкой',-9,0,[...RIM_COURT_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[42,23,58,27],[27,21,41,25],[8,20,26,23],[13,11,16,23],[7,6,23,10]],
  steps:L.shaftTreads.map((f):Span=>[13,16,f]),
  openings:roadLink?[[59,23,59,27]]:[],
 },ents,{zone:'hisor',secret:true,indoor:true,dark:.32,sceneryDensity:0,platformRating:5,puzzleRating:2,note:'Медная заклёпка под наружным кольцом, хранилище ремонта и сухие уступы для обратного пути.'});
}
