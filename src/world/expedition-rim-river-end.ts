import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_RIVER_END_ROOM,RIM_RIVER_END_MASK,RIM_RIVER_END_LAYOUT as L} from './river-rim-end-route';
type Span=[number,number,number];
export function makeRimRiverEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'save',x:L.samovar[0],y:L.samovar[1]},
  {type:'rimRiverEndFerryman',x:L.ferryman[0],y:L.ferryman[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'За протокой видна крыша Кордона. На острове остался огонь для поздних путников.',textTg:'Паси шохоби дарё боми посгоҳ намоён аст. Дар ҷазира барои мусофирони дермонда чароғ боқист.',textEn:'The ranger post roof lies beyond the channel. A light remains on the island for late travellers.'},
  {type:'sign',x:L.bankVista[0],y:L.bankVista[1],wall:true,text:'Под настилом сохранилась вода. После разлива мост подняли, чтобы не пришлось снова нырять.',textTg:'Зери тахтаҳо об боқӣ мондааст. Пас аз обхезӣ пулро баланд карданд, то боз ғӯта задан лозим нашавад.',textEn:'Water remained beneath the deck. After the flood they raised the bridge so no one had to dive again.'},
 ];
 return build(RIM_RIVER_END_ROOM,'Чайхана у туранги',2,12,[...RIM_RIVER_END_MASK],{
  piers:[[1,88,1]],sealBoundaries:true,shafts:[[65,29,87,32],[77,28,83,28],[84,11,87,32],[8,5,87,10],[31,12,59,15]],
  steps:[...L.ladderTreads.map((f):Span=>[84,87,f]),...(roadLink?[[...L.bridge] as Span]:[])],water:[[...L.water]],openings:roadLink?[[73,33,76,33]]:[],
 },ents,{zone:'tugai',indoor:false,dark:.08,sceneryDensity:0,platformRating:3,puzzleRating:1,note:'Сухая чайхана на острове. Наверху настил и вид на Кордон; под настилом вода. Здесь не нужно повторять переправу.'});
}
