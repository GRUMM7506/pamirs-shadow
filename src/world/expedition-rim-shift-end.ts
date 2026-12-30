import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_SHIFT_END_ROOM,RIM_SHIFT_END_MASK,RIM_SHIFT_END_LAYOUT as L} from './shift-rim-end-route';
type Span=[number,number,number];
export function makeRimShiftEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimShiftGul',x:L.boss[0],y:L.boss[1]},
  {type:'sign',x:L.shelterRead[0],y:L.shelterRead[1],wall:true,
   text:'У забоя работали вдвоём. Когда звенел верхний крепёж, второй мастер ждал у нижнего настила.',
   textTg:'Дар забой ду нафар кор мекарданд. Вақте такягоҳи боло садо медод, устои дуюм дар саҳни поён мунтазир мемонд.',
   textEn:'Two miners worked the face. When the upper braces rang, the other waited below.'},
 ];
 return build(RIM_SHIFT_END_ROOM,'Штольня немого забоя',-27,32,[...RIM_SHIFT_END_MASK],{
  piers:[[1,118,1]],sealBoundaries:true,
  shafts:[[14,6,52,10],[43,9,46,30],[47,23,98,30],...(roadLink?[[43,1,46,8] as [number,number,number,number]]:[])],
  steps:[[...L.upperTier],...L.shaftTreads.filter(f=>roadLink||f>=11).map((f):Span=>[L.shaft[0],L.shaft[1],f])],
  blocks:[[L.ceiling[0],22,L.ceiling[1],L.ceiling[2]]],
  openings:roadLink?[[43,0,46,0]]:[],
 },ents,{zone:'caves',indoor:true,dark:.43,sceneryDensity:0,platformRating:7,puzzleRating:3,
 note:'Каменный гул бьёт по одному ярусу. На аварийной лестнице безопасно даже во время боя.'});
}
