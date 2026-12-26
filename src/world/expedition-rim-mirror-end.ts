import {build} from './expedition-build';
import {RIM_MIRROR_END_LAYOUT as L,RIM_MIRROR_END_MASK,RIM_MIRROR_END_ROOM} from './mirror-end-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimMirrorEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimMirrorEndTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,
   text:'Отсюда лодки казались щепками. Смотрительница знала каждую по следу на воде.',
   textTg:'Аз ин ҷо қаиқҳо мисли чӯбча менамуданд. Посбон ҳар қаиқро аз пайи рӯи об мешинохт.',
   textEn:'Boats looked like splinters from here. The keeper knew each by its wake.'},
 ];
 return build(RIM_MIRROR_END_ROOM,'Линза над Искандеркулем',-19,-27,[...RIM_MIRROR_END_MASK],{
  piers:[[1,118,1]],sealBoundaries:true,
  shafts:[[6,6,28,10],[29,7,46,11],[47,8,57,12],[58,5,62,15],[63,5,63,12],[64,4,71,12],[72,6,101,12],[102,6,107,32],[108,6,115,12]],
  steps:L.shaftTreads.map((f):Span=>[102,107,f]),blocks:[[63,9,71,9]],
  openings:roadLink?[[103,33,106,33]]:[],
 },ents,{zone:'lake',indoor:true,dark:.24,sceneryDensity:0,platformRating:8,puzzleRating:2,
 note:'Сухой колодец под низким сводом; разворот и второй импульс над уступом.'});
}
