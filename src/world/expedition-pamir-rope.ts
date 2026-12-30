import {build} from './expedition-build';
import {PAMIR_ROPE_GATE,PAMIR_ROPE_LAYOUT as L,PAMIR_ROPE_MASK,PAMIR_ROPE_ROOM} from './pamir-rope-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];type Span=[number,number,number];
export function makePamirRope(track10Link=false,track01Link=false):RoomDef{
  const [bl,br,b]=L.bottom,[tl,tr,t]=L.roof,openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'sign',x:L.lowerSign[0],y:L.lowerSign[1],wall:true,
      text:'Последнего ждали у каната. На обратном пути проводник не просил никого повторять испытание.',
      textTg:'Охирин касро назди таноб интизор мешуданд. Роҳбалад дар роҳи бозгашт аз касе такрори озмоишро намехост.',
      textEn:'They waited for the last person by the rope. On the way back, the guide asked no one to repeat the trial.'},
    {type:'sign',x:L.lookout[0],y:L.lookout[1],wall:true,
      text:'Отсюда виден первый навес. Следы исчезнут к утру, а канат останется для следующего путника.',
      textTg:'Аз ин ҷо айвони аввал намудор аст. Изҳо то саҳар нопадид мешаванд, аммо таноб барои роҳгузари дигар мемонад.',
      textEn:'The first shelter is visible from here. The tracks will vanish by morning, but the rope will stay for the next traveler.'},
  ];
  if(track10Link){openings.push([bl,b,br,b]);ents.push({type:'gate',x:bl,y:b,w:br-bl+1,h:1,flag:PAMIR_ROPE_GATE,style:'stone'});}
  if(track01Link){openings.push([tl,t,tr,t]);ents.push({type:'gate',x:tl,y:t,w:tr-tl+1,h:1,flag:PAMIR_ROPE_GATE,style:'stone'});}
  return build(PAMIR_ROPE_ROOM,'Канат проводника',28,-12,[...PAMIR_ROPE_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[[11,1,18,49],[19,5,50,10],[6,26,10,29],[19,43,24,47]],
    steps:L.steps.map((s):Span=>[...s]),
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:1,puzzleRating:0,
    note:'Опущенный канат соединяет финиш с первым навесом. Сухие страхующие деревянные площадки позволяют вернуться в обе стороны.'});
}
