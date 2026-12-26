import {build} from './expedition-build';
import {RIM_KILN_END_LAYOUT as L,RIM_KILN_END_MASK,RIM_KILN_END_ROOM} from './kiln-rim-end-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
type Box=[number,number,number,number];
export function makeRimKilnEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimKilnEndTrial',x:L.control[0],y:L.control[1]},
  {type:'crystal',x:L.crystal[0],y:L.crystal[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'На глине остались ладони мастеров. Каждая чаша прошла через несколько рук.',
   textTg:'Дар гил изи кафи дасти устоён монд. Ҳар коса аз чанд даст гузашт.',
   textEn:'The clay kept the palms of its makers. Every bowl had passed through several hands.'},
  {type:'sign',x:L.eastVista[0],y:L.eastVista[1],wall:true,text:'На последней чаше печи оставили все имена, даже ученика.',
   textTg:'Дар косаи охирини кӯра ҳамаи номҳо, ҳатто номи шогирдро гузоштанд.',
   textEn:'The last bowl bore every name, even the apprentice’s.'},
 ];
 return build(RIM_KILN_END_ROOM,'Последний обжиг',-37,-14,[...RIM_KILN_END_MASK],{
  piers:[[1,118,1]],sealBoundaries:true,
  shafts:[[6,6,28,10],[29,7,34,11],[35,8,55,12],[44,4,53,7],[56,6,71,12],[72,6,77,32],[78,6,112,12]],
  steps:[...L.shaftTreads.map((f):Span=>[72,77,f]),...L.treads.map((s):Span=>[...s]),[...L.escape]],
  blocks:[...[...L.backs,...L.fins].map((x):Box=>[x,8,x,10]),[47,8,51,8]],
  openings:roadLink?[[73,33,76,33]]:[],
 },ents,{zone:'ruins',indoor:true,dark:.32,sceneryDensity:0,platformRating:5,puzzleRating:3,
 note:'Противоположные отражатели, отметка на сухом полу и ниша последнего обжига.'});
}
