import {build} from './expedition-build';
import {RIM_RIDGE_END_LAYOUT as L,RIM_RIDGE_END_MASK,RIM_RIDGE_END_ROOM} from './ridge-end-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimRidgeEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimRidgeBoss',x:L.boss[0],y:L.boss[1]},
  {type:'sign',x:L.shelter[0],y:L.shelter[1],wall:true,
   text:'Под карнизом пережидали ветер, пока стадо не возвращалось с дальнего пастбища.',
   textTg:'Зери лабаи сангӣ бодро интизор мешуданд, то рама аз чарогоҳи дур баргардад.',
   textEn:'They waited out the wind beneath the cornice until the flock returned from the far pasture.'},
 ];
 return build(RIM_RIDGE_END_ROOM,'Круг под карнизом',5,-27,[...RIM_RIDGE_END_MASK],{
  piers:[[1,88,1]],sealBoundaries:true,
  shafts:[[6,6,31,10],[26,7,28,29],[18,24,25,29],[29,12,72,15],
   [32,6,35,15],[36,4,72,10],[73,6,76,32],[77,24,81,29]],
  steps:[[...L.shelf],[...L.retry],...L.shaftTreads.map((f):Span=>[73,76,f]),...L.shelterTreads.map((f):Span=>[26,28,f])],
  openings:roadLink?[[73,33,76,33]]:[],
 },ents,{zone:'varzob',indoor:false,dark:.12,sceneryDensity:0,platformRating:7,puzzleRating:3,
 note:'Под карнизом оставили широкий круг и низкую страховку. Возвращаться можно до встречи и после неё.'});
}
