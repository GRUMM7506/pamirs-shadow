import {build} from './expedition-build';
import {RIM_RIDGE_LAYOUT as L,RIM_RIDGE_MASK,RIM_RIDGE_ROOM} from './ridge-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimRidgeRoad(ribsLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimRidgeTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:L.shelter[0],y:L.shelter[1],wall:true,
   text:'Здесь пастухи пережидали осыпь. Каменные скобы на высоте держались дольше, чем рыхлый выступ под ними.',
   textTg:'Чӯпонҳо дар ин ҷо резиши сангро интизор мешуданд. Чангакҳои сангӣ дар боло аз лабаи нарм дертар устувор мемонданд.',
   textEn:'Shepherds waited out rockfalls here. The stone braces above lasted longer than the loose ledge below.'},
 ];
 return build(RIM_RIDGE_ROOM,'Жёлоб пастушьих крюков',5,-25,[...RIM_RIDGE_MASK],{
  piers:[[1,88,1]],sealBoundaries:true,
  shafts:[[18,24,42,29],[43,6,49,32],[36,6,42,14],[50,12,52,14],
   [53,4,57,14],[58,4,81,14]],
  steps:L.shaftTreads.map((f):Span=>[43,49,f]),
  blocks:[[L.leftWall[0],L.leftWall[1],L.leftWall[0],L.leftWall[2]],
   [L.rightWall[0],L.rightWall[1],L.rightWall[0],L.rightWall[2]],
   [L.ceiling[0],L.ceiling[2],L.ceiling[1],L.ceiling[2]],
   [L.launch[0],L.launch[2],L.launch[1],L.launch[2]],
   [L.finish[0],L.finish[2],L.finish[1],L.finish[2]],[47,30,49,30]],
  openings:ribsLink?[[43,33,46,33]]:[],
 },ents,{zone:'varzob',indoor:false,dark:.14,sceneryDensity:0,platformRating:8,puzzleRating:2,
 note:'Две крепкие полосы камня, осыпающийся выступ и короткий сухой возврат к скобам.'});
}
