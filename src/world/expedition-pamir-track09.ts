import {build} from './expedition-build';
import {PAMIR_TRACK09_GATE,PAMIR_TRACK09_LAYOUT as L,PAMIR_TRACK09_MASK,PAMIR_TRACK09_ROOM} from './pamir-track09-route';
import {PAMIR_TRACK10_GATE,PAMIR_TRACK10_LAYOUT as T10} from './pamir-track10-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
export function makePamirTrack09(priorLink=false,track10Link=false):RoomDef{
  const [x,t,b]=L.east;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'platform',...L.platform},
    {type:'pamirTrackLee',x:L.control[0],y:L.control[1]},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Здесь прижимали полог к раме, пока ветер не менял направление.',textTg:'Дар ин ҷо пардаро ба чорчӯба маҳкам медоштанд, то бод самташро иваз кунад.',textEn:'They held the canopy against the frame here until the wind shifted.'},
    {type:'sign',x:6,y:28,wall:true,text:'Встречный ветер отнимает время, но не повод оставить спутника.',textTg:'Боди рӯбарӯ вақтро мегирад, аммо баҳона барои танҳо гузоштани ҳамсафар нест.',textEn:'A headwind takes time, but is no reason to leave a companion.'},
  ];
  if(priorLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_TRACK09_GATE,style:'stone'});
  if(track10Link)ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:PAMIR_TRACK10_GATE,style:'stone'});
  const room=build(PAMIR_TRACK09_ROOM,'Встречная струя',29,-6,[...PAMIR_TRACK09_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,openings:[...(priorLink?[[x,t,x,b] as [number,number,number,number]]:[]),...(track10Link?[[13,0,16,0] as [number,number,number,number]]:[])],
    shafts:[
      [5,4,11,10],[12,3,19,44],...(track10Link?[[13,1,19,2] as [number,number,number,number]]:[]),[20,4,25,10],[26,4,29,15],
      [30,10,42,15],[43,5,45,10],[43,13,44,15],[45,13,45,14],[46,4,49,14],
      [50,3,84,10],[50,12,84,15],[85,3,89,15],
      [90,5,118,10],[102,11,109,29],[110,23,116,27],
      [3,23,11,28],[20,39,28,44],
    ],
    steps:[
      ...L.shaft.treads.map((f):Span=>[12,19,f]),
      ...(track10Link?T10.priorSteps.map((s):Span=>[...s]):[]),
      ...L.lowerAccess.map((s):Span=>[...s]),...L.upperAccess.map((s):Span=>[...s]),
      [...L.recovery],
      ...[11,14,17,20,23,26,29].map((f):Span=>[102,109,f]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:9,puzzleRating:2,
    note:'Против живой встречной струи двигаться за кареткой. На льду затормозить до края перед иглами; промах ловит нижняя полка.'});
  for(const [l,r,f,ch] of [[...L.ice,'I'],[...L.spikes,'^']] as const)for(let x=l;x<=r;x++)room.rows[f]=room.rows[f]!.slice(0,x)+ch+room.rows[f]!.slice(x+1);
  return room;
}
