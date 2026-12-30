import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_SHIFT_CACHE_ROOM,RIM_SHIFT_CACHE_MASK,RIM_SHIFT_CACHE_LAYOUT as L} from './shift-rim-cache-route';
type Span=[number,number,number];
export function makeRimShiftCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimShiftCacheClaim',x:L.claim[0],y:L.claim[1]},
  {type:'sign',x:L.note[0],y:L.note[1],wall:true,
   text:'Высоты мерили от одной засечки. Странные прозвища на листке — имена тех, кто держал рейку.',
   textTg:'Баландиро аз як нишона месанҷиданд. Лақабҳои варақ номҳои онҳоеанд, ки чӯби ченкуниро нигоҳ медоштанд.',
   textEn:'Heights were measured from a single notch. The nicknames belong to the crew who held the survey rod.'},
 ];
 return build(RIM_SHIFT_CACHE_ROOM,'Глухой карман маркшейдера',-24,31,[...RIM_SHIFT_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[7,6,45,10],[42,6,53,12],[44,13,47,29],[34,23,56,29],...(roadLink?[[13,1,16,5] as [number,number,number,number]]:[])],
  steps:[...L.shaftTreads.map((f):Span=>[L.shaft[0],L.shaft[1],f]),...(roadLink?L.roofTreads.map((f):Span=>[13,16,f]):[])],
  openings:roadLink?[[13,0,16,0]]:[],
 },ents,{zone:'caves',secret:true,indoor:true,dark:.45,sceneryDensity:0,platformRating:4,puzzleRating:2,
 note:'Засечка под третьей балкой, сухой служебный ход и листок смены.'});
}
