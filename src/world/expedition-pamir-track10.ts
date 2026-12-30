import {PAMIR_ROPE_GATE,PAMIR_ROPE_LAYOUT as R} from './pamir-rope-route';
import {build} from './expedition-build';
import {PAMIR_TRACK10_GATE,PAMIR_TRACK10_LAYOUT as L,PAMIR_TRACK10_MASK,PAMIR_TRACK10_ROOM} from './pamir-track10-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
export function makePamirTrack10(priorLink=false,ropeLink=false):RoomDef{
  const [l,r,y]=L.bottom;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'anchor',x:L.first[0],y:L.first[1]},
    {type:'anchor',x:L.second[0],y:L.second[1]},
    {type:'pamirTrackSnow',x:L.facet[0],y:L.facet[2],w:L.facet[1]-L.facet[0]+1},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Под снегом остаются старые следы. Прежде чем идти дальше, проводник считал тех, кто вернулся.',textTg:'Зери барф изҳои кӯҳна мемонанд. Пеш аз пеш рафтан роҳбалад касонеро мешумурд, ки баргаштаанд.',textEn:'Old tracks remain under the snow. Before going on, the guide counted those who had returned.'},
  ];
  if(priorLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_TRACK10_GATE,style:'stone'});
  if(ropeLink)ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:PAMIR_ROPE_GATE,style:'stone'});
  const room=build(PAMIR_TRACK10_ROOM,'Снег под навесом',28,-9,[...PAMIR_TRACK10_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings:[...(priorLink?[[l,y,r,y] as [number,number,number,number]]:[]),...(ropeLink?[[13,0,16,0] as [number,number,number,number]]:[])],
    shafts:[
      [6,4,19,10],...(ropeLink?[[13,1,16,3] as [number,number,number,number]]:[]),[20,5,30,10],[31,3,34,48],[35,4,53,10],
      [35,22,44,26],[35,35,38,44],[35,46,38,48],
      [39,35,41,48],[42,35,44,44],[42,47,44,48],
      [45,35,65,48],[66,35,72,42],[66,44,72,48],
      [73,35,77,48],[78,35,85,36],[78,38,85,48],[86,35,88,48],
    ],
    blocks:[[67,34,72,37],[46,42,49,42]],
    steps:[
      ...L.shaft.treads.map((f):Span=>[31,34,f]),
      [...L.pogoRecovery],...L.ringRecovery.map((s):Span=>[...s]),...L.doubleRecovery.map((s):Span=>[...s]),
      ...(priorLink?[[43,46,49] as Span]:[]),...(ropeLink?R.upperSteps.map((s):Span=>[...s]):[]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:10,puzzleRating:3,
    note:'Три полосы снега: отбой, два кольца Нити, запасённый второй прыжок из-под навеса. Верёвку освобождают только после серии.'});
  for(let x=L.facet[0];x<=L.facet[1];x++){const f=L.facet[2];room.rows[f]=room.rows[f]!.slice(0,x)+'I'+room.rows[f]!.slice(x+1);}
  return room;
}
