import {build} from './expedition-build';
import {PAMIR_TRACK03_GATE,PAMIR_TRACK03_LAYOUT as L,PAMIR_TRACK03_MASK,PAMIR_TRACK03_ROOM} from './pamir-track03-route';
import {PAMIR_TRACK04_GATE,PAMIR_TRACK04_LAYOUT as T4} from './pamir-track04-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makePamirTrack03(priorLink=false,track04Link=false):RoomDef{
  const [x1,x2,y]=L.bottom;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'pamirTrackGlove',x:L.control[0],y:L.control[1]},
    {type:'sign',x:14,y:10,wall:true,text:'На этой полке проверяли крепления. Один человек держал страховку другого.',textTg:'Дар ҳамин раф бандҳоро месанҷиданд. Як кас дигареро бо ресмон нигоҳ медошт.',textEn:'The anchors were checked on this shelf. One person held the safety line for another.'},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Зимой белый гребень исчезает первым. Здесь связку собирали вместе перед спуском.',textTg:'Дар зимистон қаторкӯҳи сафед аввал нопадид мешавад. Пеш аз фуромадан дар ин ҷо ҳамаро ҷамъ мекарданд.',textEn:'In winter the white ridge vanishes first. The party gathered here before descending.'},
  ];
  if(priorLink)ents.push({type:'gate',x:x1,y,w:x2-x1+1,h:1,flag:PAMIR_TRACK03_GATE,style:'stone'});
  if(track04Link)ents.push({type:'gate',x:133,y:33,w:4,h:1,flag:PAMIR_TRACK04_GATE,style:'stone'});
  const openings:Box[]=priorLink?[[x1,y,x2,y]]:[];
  if(track04Link)openings.push([133,33,136,33]);
  const r=build(PAMIR_TRACK03_ROOM,'Рукавица',31,-16,[...PAMIR_TRACK03_MASK],{
    piers:[[1,148,1]],sealBoundaries:true,openings,
    shafts:[
      [9,4,24,10],[25,4,34,13],[35,7,39,14],
      [21,22,39,29],
      [40,5,49,32],[50,4,63,14],[64,11,64,14],[65,4,69,14],
      [70,2,77,7],[70,12,77,14],[78,2,86,14],[87,2,94,7],[87,11,94,14],
      [95,4,103,10],[104,6,117,13],[118,4,128,10],[129,3,146,10],
      ...(track04Link?[[95,11,99,14],[130,11,138,32]] as Box[]:[]),
    ],
    blocks:[[47,30,49,30]],
    steps:[
      ...L.lowerShaft.treads.map((f):Span=>[40,49,f]),
      ...(track04Link?[...T4.priorRecovery.map((s):Span=>[...s]),...T4.priorShaft.treads.map((f):Span=>[130,138,f])]:[]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:8,puzzleRating:2,
    note:'Под низкой кровлей два встречных отскока, над льдом рывок; ниже настоящий ловчий настил.'});
  for(let x=L.ice[0];x<=L.ice[1];x++){
    const f=L.ice[2];r.rows[f]=r.rows[f]!.slice(0,x)+'I'+r.rows[f]!.slice(x+1);
  }
  return r;
}
