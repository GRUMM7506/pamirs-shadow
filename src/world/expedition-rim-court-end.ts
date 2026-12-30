import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_COURT_END_ROOM,RIM_COURT_END_MASK,RIM_COURT_END_LAYOUT as L} from './court-rim-end-route';
type Span=[number,number,number];
export function makeRimCourtEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'anchor',x:L.ring[0],y:L.ring[1]},
  {type:'rimCourtEndTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Сад просыпался раньше караула. Отсюда видели, кто первым открывал калитку.',textTg:'Боғ пеш аз навбатдорон бедор мешуд. Аз ин ҷо медиданд, ки кӣ аввал даричаро мекушод.',textEn:'The garden woke before the watch. From here they saw who first opened the little gate.'},
  {type:'sign',x:L.garden[0],y:L.garden[1],wall:true,text:'Зеркало разворачивали к стене, когда кромка ловила свет. Внизу оставалась сухая лестница.',textTg:'Оинаро сӯи девор мегардонданд, вақте канораш нур мегирифт. Поён зинаи хушк мемонд.',textEn:'They turned the mirror toward the wall when its edge caught the light. A dry stair remained below.'},
 ];
 return build(RIM_COURT_END_ROOM,'Караул над садом',-8,-1,[...RIM_COURT_END_MASK],{
  piers:[[1,118,1]],sealBoundaries:true,
  shafts:[[8,5,38,10],[39,6,86,12],[73,13,76,32],[65,29,87,32],[73,24,87,27],[88,20,95,32],[96,20,112,23],[96,25,112,32]],
  steps:[...L.shaftTreads.map((f):Span=>[73,76,f]),[...L.retry]],
  openings:roadLink?[[73,33,76,33]]:[],
 },ents,{zone:'hisor',indoor:false,sceneryDensity:0,platformRating:6,puzzleRating:3,note:'Наружное зеркало, широкий балкон и сухая лестница к саду. Решение у главной печати остаётся отдельным.'});
}
