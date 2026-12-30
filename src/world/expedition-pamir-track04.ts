import {build} from './expedition-build';
import {PAMIR_TRACK04_GATE,PAMIR_TRACK04_LAYOUT as L,PAMIR_TRACK04_MASK,PAMIR_TRACK04_ROOM} from './pamir-track04-route';
import {PAMIR_TRACK05_GATE} from './pamir-track05-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
export function makePamirTrack04(priorLink=false,track05Link=false):RoomDef{
  const [l,r,y]=L.roof;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'pamirTrackOverhang',x:L.control[0],y:L.control[1]},
    {type:'sign',x:40,y:38,wall:true,text:'Здесь ждали уставших. Никого не заставляли спускаться одного.',textTg:'Дар ин ҷо хастагонро интизор мешуданд. Ҳеҷ касро маҷбур намекарданд, танҳо фурояд.',textEn:'They waited here for the weary. Nobody was made to descend alone.'},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'На ветру узлы проверяют ещё раз, даже если они держались вчера.',textTg:'Дар шамол гиреҳҳоро боз месанҷанд, ҳатто агар дирӯз устувор буданд.',textEn:'In the wind, knots are checked again, even if they held yesterday.'},
  ];
  if(priorLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_TRACK04_GATE,style:'stone'});
  if(track05Link)ents.push({type:'gate',x:30,y:57,w:1,h:5,flag:PAMIR_TRACK05_GATE,style:'stone'});
  const result=build(PAMIR_TRACK04_ROOM,'Под скальным козырьком',35,-14,[...PAMIR_TRACK04_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings:[...(priorLink?[[l,y,r,y] as [number,number,number,number]]:[]),...(track05Link?[[30,57,30,61] as [number,number,number,number]]:[])],
    shafts:[
      [7,4,12,9],[13,1,19,11],[20,4,27,11],[28,6,30,11],
      [31,4,34,61],[35,4,39,11],[40,3,49,9],
      [35,22,43,26],[35,34,44,38],
      [35,50,46,54],[35,56,46,61],
      [46,46,50,61],[51,46,57,48],[51,54,57,61],
      [58,54,58,61],
    ],
    steps:[
      ...L.roofSteps.map((s):Span=>[...s]),
      ...L.shaft.treads.map((f):Span=>[31,34,f]),
      ...L.recovery.map((s):Span=>[...s]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:9,puzzleRating:2,
    note:'Сберечь второй импульс до открытого края козырька, поймать высокую полку и растянуть страховочную сетку.'});
  if(track05Link)for(const y of [57,60])result.rows[y]=result.rows[y]!.slice(0,31)+'.'+result.rows[y]!.slice(32);
  return result;
}
