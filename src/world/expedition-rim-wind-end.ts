import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_WIND_END_ROOM,RIM_WIND_END_MASK,RIM_WIND_END_LAYOUT as L} from './wind-rim-end-route';
type Span=[number,number,number];
export function makeRimWindEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'anchor',x:L.ring[0],y:L.ring[1]},
  {type:'rimWindEndTrial',x:L.control[0],y:L.control[1]},
  {type:'save',x:L.samovar[0],y:L.samovar[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,
   text:'Отсюда виден последний перевал. Горячая вода остаётся тем, кто идёт следом.',
   textTg:'Аз ин ҷо ағбаи охирин дида мешавад. Оби гарм барои онҳое мемонад, ки аз пас меоянд.',
   textEn:'The last pass is visible from here. Hot water is kept for those who follow.'},
  {type:'sign',x:L.serviceRead[0],y:L.serviceRead[1],wall:true,
   text:'Запасные ремни держали здесь, под скалой, чтобы снег не заносил лестницу.',
   textTg:'Тасмаҳои эҳтиётиро ин ҷо, зери санг, нигоҳ медоштанд, то барф нардбонро напӯшонад.',
   textEn:'Spare straps were kept under this rock, where snow could not bury the ladder.'},
 ];
 return build(RIM_WIND_END_ROOM,'Чайхана последнего перевала',39,-6,[...RIM_WIND_END_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,39,57,44],[30,25,33,44],[34,23,37,26],[34,28,37,32],[38,19,44,32],
   [45,17,54,23],[45,25,54,32],[55,5,57,44],[34,5,54,10],
   [20,45,23,55],[12,52,24,55]],
  steps:[...L.lookoutTreads.map((f):Span=>[L.ladder[0],L.ladder[1],f]),...L.shaftTreads.map((f):Span=>[L.shaft[0],L.shaft[1],f]),[...L.retry],
   ...L.serviceTreads.map((f):Span=>[L.serviceShaft[0],L.serviceShaft[1],f])],
  openings:roadLink?[[0,40,0,44]]:[],
 },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:7,puzzleRating:2,
 note:'Последнее кольцо ведёт к тёплому окну. Нижний служебный ход открыт даже до спуска аварийной лестницы.'});
}
