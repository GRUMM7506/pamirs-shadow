import {build} from './expedition-build';
import type {RoomDef,EntDef} from './room';
import {RIM_WIND_CACHE_ROOM,RIM_WIND_CACHE_MASK,RIM_WIND_CACHE_LAYOUT as L} from './wind-rim-cache-route';
type Span=[number,number,number];
export function makeRimWindCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimWindCacheClaim',x:L.claim[0],y:L.claim[1]},
  {type:'sign',x:L.lowerRead[0],y:L.lowerRead[1],wall:true,text:'Сухие ремни берегли от наледи. Под снегом оставался проход.',textTg:'Тасмаҳои хушкро аз ях нигоҳ медоштанд. Зери барф роҳ мемонд.',textEn:'Dry straps were kept free of ice. A passage remained beneath the snow.'},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Далеко внизу — дорога, по которой идут следующие проводники.',textTg:'Дур дар поён роҳест, ки роҳбаладони баъдӣ аз он мегузаранд.',textEn:'Far below is the road the next guides will follow.'},
 ];
 return build(RIM_WIND_CACHE_ROOM,'Мешок под снеговой бровкой',38,-7,[...RIM_WIND_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[8,5,51,10],[13,11,16,32],[8,27,20,30],[17,31,20,32]],
  steps:L.shaftTreads.map((f):Span=>[13,16,f]),
  openings:roadLink?[[13,33,16,33]]:[],
 },ents,{zone:'pamir',secret:true,indoor:true,dark:.25,sceneryDensity:0,platformRating:5,puzzleRating:2,
 note:'Красная стропа над снежной кромкой, сухое хранилище проводников и безопасный обратный спуск.'});
}
