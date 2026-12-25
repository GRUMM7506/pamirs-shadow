import {build} from './expedition-build';
import {PAMIR_TRACK05_GATE,PAMIR_TRACK05_LAYOUT as L,PAMIR_TRACK05_MASK,PAMIR_TRACK05_ROOM} from './pamir-track05-route';
import {PAMIR_TRACK06_GATE} from './pamir-track06-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
export function makePamirTrack05(priorLink=false,track06Link=false):RoomDef{
  const [x,t,b]=L.east;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'pamirTrackIceRebound',x:L.facet[0],y:L.facet[2],w:L.facet[1]-L.facet[0]+1},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'На льду шаги не слышны далеко. Идти надо так, чтобы человек позади видел следующий край.',textTg:'Рӯйи ях қадамҳо аз дур шунида намешаванд. Чунон рав, ки ҳамроҳи қафо канори дигарро бинад.',textEn:'On the ice, footsteps do not carry far. Walk so the person behind can see the next edge.'},
    {type:'sign',x:9,y:28,wall:true,text:'Здесь меняли промёрзшие перчатки перед последним спуском.',textTg:'Дар ин ҷо пеш аз фуромади охирин дастпӯшакҳои яхбастаро иваз мекарданд.',textEn:'Frozen gloves were changed here before the last descent.'},
  ];
  if(priorLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_TRACK05_GATE,style:'stone'});
  if(track06Link)ents.push({type:'gate',x:43,y:50,w:4,h:1,flag:PAMIR_TRACK06_GATE,style:'stone'});
  const r=build(PAMIR_TRACK05_ROOM,'Отбой на льду',33,-11,[...PAMIR_TRACK05_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings:[...(priorLink?[[x,t,x,b] as [number,number,number,number]]:[]),...(track06Link?[[43,50,46,50] as [number,number,number,number]]:[])],
    shafts:[
      [4,4,17,10],[18,3,25,39],[26,4,29,10],[30,5,46,12],
      [47,3,58,9],[59,5,71,12],[72,4,88,10],
      [6,24,17,28],[10,35,17,39],[26,35,43,39],
      [44,35,47,46],[48,35,50,39],[48,44,50,46],
      [51,36,57,42],[51,44,58,46],
      ...(track06Link?[[43,47,46,49] as [number,number,number,number]]:[]),
    ],
    steps:[
      ...L.shaft.treads.map((f):Span=>[18,25,f]),[...L.ledge],
      ...L.recovery.map((s):Span=>[...s]),
      ...(track06Link?[[43,46,47] as Span]:[]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:8,puzzleRating:2,
    note:'Разогнаться по льду, ударить вниз по светлой грани, развернуться в действительном отскоке и поймать уступ.'});
  for(const [l,rgt,f] of [L.ice,L.facet])for(let x=l;x<=rgt;x++)r.rows[f]=r.rows[f]!.slice(0,x)+'I'+r.rows[f]!.slice(x+1);
  return r;
}
