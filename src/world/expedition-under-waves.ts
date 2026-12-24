import {build} from './expedition-build';
import {UNDER_WAVES_GATE,UNDER_WAVES_LAYOUT as W,UNDER_WAVES_MASK,UNDER_WAVES_ROOM} from './under-waves-route';
import type {EntDef,RoomDef} from './room';
import {UNDER_CUT_GATE,UNDER_CUT_LAYOUT as C} from './under-cut-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeUnderWaves(retakeLink=false,cutLink=false):RoomDef{
  const [l,r,y]=W.waves,[sl,sr]=W.stairs.span;
  const openings:Box[]=retakeLink?[[l,y,r,y]]:[];
  const ents:EntDef[]=[
    {type:'start',x:W.start[0],y:W.start[1]},
    {type:'underWavesTrial',x:W.clapper[0],y:W.clapper[1]},
  ];
  if(retakeLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:UNDER_WAVES_GATE,style:'stone'});
  const [cx,ct,cb]=C.waves;
  if(cutLink){openings.push([cx,ct,cx,cb]);ents.push({type:'gate',x:cx,y:ct,w:1,h:cb-ct+1,flag:UNDER_CUT_GATE,style:'stone'});}
  const cutApron:Box[]=cutLink?[[1,ct,3,cb]]:[];
  return build(UNDER_WAVES_ROOM,'Без зрителей',-4,25,[...UNDER_WAVES_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[
      [4,5,57,10],[l,1,r,10],...cutApron,
      [sl,11,sr,30],[31,19,58,30],
    ],
    steps:[
      ...W.entry.treads.slice(0,-1).map((f):Span=>[l,r,f]),
      ...W.stairs.treads.slice(0,-1).map((f):Span=>[sl,sr,f]),
    ],
  },ents,{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:4,puzzleRating:3,
    note:'Пустые места для зрителей, хлопушка у живого настила; уход по боковым ступеням не перекрывает обратный люк.'});
}
