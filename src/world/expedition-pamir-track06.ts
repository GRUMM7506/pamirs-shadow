import {build} from './expedition-build';
import {PAMIR_TRACK06_GATE,PAMIR_TRACK06_LAYOUT as L,PAMIR_TRACK06_MASK,PAMIR_TRACK06_ROOM} from './pamir-track06-route';
import {PAMIR_TRACK07_GATE} from './pamir-track07-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
export function makePamirTrack06(priorLink=false,track07Link=false):RoomDef{
  const [l,r,y]=L.roof;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'anchor',x:L.first[0],y:L.first[1]},
    {type:'anchor',x:L.second[0],y:L.second[1]},
    {type:'pamirTrackRings',x:L.control[0],y:L.control[1]},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Сюда возвращались, чтобы просушить связку перед следующим гребнем.',textTg:'Барои пеш аз қаторкӯҳи навбатӣ хушк кардани ресмонҳо ба ин ҷо бармегаштанд.',textEn:'They returned here to dry the rope before the next ridge.'},
    {type:'sign',x:70,y:28,wall:true,text:'Крепления проверяли попарно. Если одна скоба слабла, вторая держала человека.',textTg:'Чангаҳоро ҷуфт-ҷуфт месанҷиданд. Агар яке суст мешуд, дигаре одамро нигоҳ медошт.',textEn:'The braces were checked in pairs. If one loosened, the other held the person.'},
  ];
  if(priorLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_TRACK06_GATE,style:'stone'});
  if(track07Link)ents.push({type:'gate',x:73,y:50,w:4,h:1,flag:PAMIR_TRACK07_GATE,style:'stone'});
  return build(PAMIR_TRACK06_ROOM,'Парные серьги',34,-8,[...PAMIR_TRACK06_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings:[...(priorLink?[[l,y,r,y] as [number,number,number,number]]:[]),...(track07Link?[[73,50,76,50] as [number,number,number,number]]:[])],
    shafts:[
      [4,4,12,10],[13,1,19,11],[20,4,29,11],[30,4,37,9],[38,4,44,11],
      [45,2,60,15],[61,3,69,10],[61,12,65,15],
      [70,4,77,10],[78,4,85,46],
      [66,23,77,28],[71,35,77,40],[67,43,77,46],
      ...(track07Link?[[73,47,76,49] as [number,number,number,number]]:[]),
    ],
    blocks:[[48,2,48,4],[57,2,57,5]],
    steps:[
      ...L.roofSteps.map((s):Span=>[...s]),
      [...L.leftRecovery],[...L.rightRecovery],
      ...L.shaft.treads.map((f):Span=>[78,85,f]),
      ...(track07Link?[[73,76,47] as Span]:[]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:9,puzzleRating:2,
    note:'Два кольца Нити над настоящим ловчим настилом. Отпустить первый бросок до подброса и взять второе в падении.'});
}
