import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_CLOUD_END_ROOM,RIM_CLOUD_END_MASK,RIM_CLOUD_END_LAYOUT as L} from './cloud-rim-end-route';
type Span=[number,number,number];
export function makeRimCloudEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'save',x:L.samovar[0],y:L.samovar[1]},
  {type:'rimCloudEndKeeper',x:L.host[0],y:L.host[1]},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Оқсукон белеет внизу. Отсюда виден путь, которым поднялись. Пиала ждёт путника, пришедшего пешком.',textTg:'Оқсукон дар поён сафед метобад. Аз ин ҷо роҳи тайкарда намоён аст. Пиёла мусофири пиёдаро интизор аст.',textEn:'Oqsukon gleams below. From here, the path just climbed is visible. A bowl of tea waits for the traveller.'},
  {type:'sign',x:L.eastVista[0],y:L.eastVista[1],wall:true,text:'Под выступом ветер ещё дует. На сухой полке можно передохнуть.',textTg:'Зери барҷастагӣ бод ҳанӯз мевазад. Дар рафи хушк дам гирифтан мумкин аст.',textEn:'Wind still blows below the ledge. The dry shelf is a place to catch your breath.'},
 ];
 return build(RIM_CLOUD_END_ROOM,'Чайхана над солончаками',-26,-26,[...RIM_CLOUD_END_MASK],{
  piers:[[1,118,1]],sealBoundaries:true,
  shafts:[[64,27,87,32],[84,4,87,32],[88,4,115,10],[55,4,83,10],[33,6,54,12],[7,4,32,10]],
  steps:[...L.ladderTreads.map((f):Span=>[84,87,f]),...(roadLink?[[...L.bridge] as Span]:[])],
  openings:roadLink?[[73,33,76,33]]:[],
 },ents,{zone:'asht',indoor:false,dark:.06,sceneryDensity:0,platformRating:3,puzzleRating:1,note:'Чайхана на сухом каменном уступе над Оқсуконом. Лестница поднимает от нижнего люка, солончак виден с дальней полки.'});
}
