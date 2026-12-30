import {build} from './expedition-build';
import {RIM_MIRROR_CACHE_LAYOUT as L,RIM_MIRROR_CACHE_MASK,RIM_MIRROR_CACHE_ROOM} from './mirror-cache-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimMirrorCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimMirrorCacheTrial',x:L.control[0],y:L.control[1]},
  {type:'current',x:L.surface[0],y:L.surface[1],w:L.surface[2],h:L.surface[3],flow:L.surfaceFlow,period:L.period,readable:true},
  {type:'current',x:L.deep[0],y:L.deep[1],w:L.deep[2],h:L.deep[3],flow:L.deepFlow,period:L.period,readable:true},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Красный поплавок держался на привязи. Под берегом оставался воздух.',
   textTg:'Шиновари сурх бо ресмон баста буд. Зери соҳил ҳаво мемонд.',
   textEn:'The red float was tethered. Air remained beneath the bank.'},
 ];
 return build(RIM_MIRROR_CACHE_ROOM,'Кармашек под красным поплавком',-19,-26,[...RIM_MIRROR_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[6,6,12,10],[13,7,16,26],[17,17,52,20],[53,17,56,27],[9,23,12,26],[17,23,27,26],[28,23,32,27],[38,23,41,27],[42,23,52,27],[57,23,58,27],[25,28,41,32]],
  steps:[...L.eastTreads.map((f):Span=>[53,56,f]),...L.westTreads.map((f):Span=>[13,16,f])],
  water:[[...L.water]],openings:roadLink?[[59,23,59,27]]:[],
 },ents,{zone:'lake',secret:true,indoor:true,dark:.35,sceneryDensity:0,platformRating:6,puzzleRating:2,
 note:'Поплавок ныряет под берег. Настоящий карман воздуха и сухая служебная галерея.'});
}
