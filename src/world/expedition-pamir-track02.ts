import {build} from './expedition-build';
import {PAMIR_TRACK02_GATE,PAMIR_TRACK02_LAYOUT as L,PAMIR_TRACK02_MASK,PAMIR_TRACK02_ROOM} from './pamir-track02-route';
import {PAMIR_TRACK03_LAYOUT as T3,PAMIR_TRACK03_GATE} from './pamir-track03-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makePamirTrack02(priorLink=false,track03Link=false):RoomDef{
  const [x,t,b]=L.west,[sl,sr]=L.shaft.span;
  const openings:Box[]=priorLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'pamirTrackGust',x:L.first[0],y:L.first[1]},
  ];
  if(priorLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_TRACK02_GATE,style:'stone'});
  if(track03Link){openings.push([73,0,76,0]);ents.push({type:'gate',x:73,y:0,w:4,h:1,flag:PAMIR_TRACK03_GATE,style:'stone'});}
  return build(PAMIR_TRACK02_ROOM,'Спор порывов',30,-14,[...PAMIR_TRACK02_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,openings,
    shafts:[
      [1,21,23,27],[24,21,26,32],[27,21,39,27],[40,19,53,24],[54,21,67,27],[68,19,78,24],[79,21,88,27],
      [sl,10,sr,27],[68,3,94,9],[95,3,97,15],[98,3,112,9],
      ...(track03Link?[[73,1,80,2] as Box]:[]),
      [89,11,94,15],[98,11,112,15],[113,4,117,15],
    ],
    steps:[
      [...L.lowerNet],[...L.lowerRecovery],[...L.upperNet],
      ...L.shaft.treads.slice(0,-1).map((f):Span=>[sl,sr,f]),
      [...L.upperRecovery],[...L.upperNearRecovery],
      ...(track03Link?T3.priorSteps.map((s):Span=>[...s]):[]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:8,puzzleRating:1,
    note:'Два встречных потока, две опоры и настоящие ловчие настилы. На спаде порыва возвращаются к первому парусу.'});
}
