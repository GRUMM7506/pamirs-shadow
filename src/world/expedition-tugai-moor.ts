import {build} from './expedition-build';
import {TUGAI_MOOR_GATE,MOOR_FARE_GATE,TUGAI_MOOR_LAYOUT as L,TUGAI_MOOR_MASK,TUGAI_MOOR_ROOM} from './moor-route';
import type {EntDef,RoomDef} from './room';
import {RIM_RIVER_ROAD_GATE,RIM_RIVER_ROAD_LAYOUT as R} from './river-rim-road-route';

type Span=[number,number,number];
type Box=[number,number,number,number];

export function makeTugaiMoor(cottonLink=false,fareLink=false,rimLink=false):RoomDef{
  const [x,t,b]=L.east,[fx,ft,fb]=L.fareEast,[wl,wr]=L.upper.span,[fl,fr]=L.fareShaft.span;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'tugaiMoorTrial',x:L.control[0],y:L.control[1]},
    {type:'sign',x:L.upper.lookout[0],y:L.upper.lookout[1],wall:true,
      text:'За излучиной видно край помоста. Пока вода не поднялась, лодки разгружали здесь.',
      textTg:'Паси хамгашти дарё канори саҳна менамояд. То баланд шудани об борро аз қаиқҳо ҳамин ҷо мефароварданд.',
      textEn:'Beyond the bend, the edge of the stage shows. Before the river rose, they unloaded the boats here.'},
  ];
  if(cottonLink){
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:TUGAI_MOOR_GATE,style:'shutter'});
  }
  if(fareLink){
    openings.push([fx,ft,fx,fb]);
    ents.push({type:'gate',x:fx,y:ft,w:1,h:fb-ft+1,flag:MOOR_FARE_GATE,style:'shutter'});
  }
  if(rimLink){openings.push([13,0,16,0]);ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:RIM_RIVER_ROAD_GATE,style:'bars'});}
  return build(TUGAI_MOOR_ROOM,'Последний причал',3,16,[...TUGAI_MOOR_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[[1,35,58,44],[11,45,25,45],[30,45,41,45],[wl,11,wr,44],[5,4,28,10],[29,2,58,7],...(rimLink?[[13,1,16,3] as Box]:[])],
    steps:[
      ...L.upper.treads.map((f):Span=>f===18?[5,7,f]:f===30||f===12?[8,10,f]:[wl,wr,f]),
      ...L.recovery.map((s):Span=>[...s]),
      ...L.fareShaft.treads.slice(0,-1).map((f):Span=>[fl,fr,f]),
      ...(rimLink?R.moorTreads.map((f):Span=>[13,16,f]):[]),
    ],
    blocks:[[26,42,29,45],[40,39,42,39],[43,42,45,42],[55,39,58,39],[8,18,10,18],[5,30,7,30]],
    water:L.water.map((w):Box=>[...w]),
  },ents,{zone:'tugai',indoor:false,dark:.08,sceneryDensity:0,platformRating:4,puzzleRating:2,
    note:'С троса — на среднюю сваю, к синей ленте. Нижняя страховка на мелководье и сухой путь обратно остаются открытыми.'});
}
