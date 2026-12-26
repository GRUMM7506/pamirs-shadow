import {build} from './expedition-build';
import {RIM_KILN_CACHE_LAYOUT as L,RIM_KILN_CACHE_MASK,RIM_KILN_CACHE_ROOM} from './kiln-rim-cache-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimKilnCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimKilnCacheTrial',x:L.control[0],y:L.control[1]},
  {type:'crystal',x:L.crystal[0],y:L.crystal[1]},
  {type:'sign',x:L.shelfNote[0],y:L.shelfNote[1],wall:true,
   text:'Плитки для ремонта носили из печи по этой лестнице. Треснувшую глазурь берегли, пока не высохнет раствор.',
   textTg:'Сафолҳои таъмирро аз кӯра ба ин зина меоварданд. Сирдори кафидаро то хушк шудани маҳлул нигоҳ медоштанд.',
   textEn:'Repair tiles were carried up these stairs from the kiln. Cracked glaze was kept until the mortar dried.'},
 ];
 return build(RIM_KILN_CACHE_ROOM,'Кладка с росписью',-38,-13,[...RIM_KILN_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[5,7,19,10],[20,7,24,24],[15,18,30,24],[31,20,40,26],[41,22,58,27]],
  steps:L.shaftTreads.map((f):Span=>[20,24,f]),
  openings:roadLink?[[59,23,59,27]]:[],
 },ents,{zone:'ruins',secret:true,indoor:true,dark:.36,sceneryDensity:0,platformRating:5,puzzleRating:3,
 note:'Глазурь выдаёт шов в косом свете. Две съёмные плитки закрывают нишу, а сухая лестница выводит обратно.'});
}
