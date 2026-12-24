import {build} from './expedition-build';
import {RETAKE_CHALK_GATE, RETAKE_LAYOUT as R, RETAKE_MASK, RETAKE_ROOM, RETAKE_STAGE_GATE, RETAKE_STAGE_NEED} from './retake-route';
import {UNDER_WAVES_GATE,UNDER_WAVES_LAYOUT as W} from './under-waves-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeRetake(chalkLink=false,stageLink=false,wavesLink=false):RoomDef{
  const [wx,wt,wb]=R.west,[rl,rr,ry]=R.roof,[gl,gr,net]=R.gap;
  const [wl,wr]=R.westShaft.span,[dl,dr]=R.rightShaft.span,[ll,lr]=R.lowerShaft.span;
  const [vl,vr,vy]=W.retake;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:R.start[0],y:R.start[1]},
    {type:'retakeTrace',x:R.trace[0],y:R.trace[1]},
  ];
  if(chalkLink){
    openings.push([wx,wt,wx,wb]);
    ents.push({type:'gate',x:wx,y:wt,w:1,h:wb-wt+1,flag:RETAKE_CHALK_GATE,style:'stone'});
  }
  if(stageLink){
    openings.push([rl,ry,rr,ry]);
    ents.push({type:'gate',x:rl,y:ry,w:rr-rl+1,h:1,flag:RETAKE_STAGE_GATE,need:RETAKE_STAGE_NEED,style:'stone'});
  }
  if(wavesLink){
    openings.push([vl,vy,vr,vy]);
    ents.push({type:'gate',x:vl,y:vy,w:vr-vl+1,h:1,flag:UNDER_WAVES_GATE,style:'stone'});
  }
  const lowerCut:Box[]=wavesLink?[[vl,47,vr,vy-1]]:[];
  const lowerRim:Span[]=wavesLink?[[vl,vr,47]]:[];
  return build(RETAKE_ROOM,'Вторая попытка',-6,22,[...RETAKE_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,openings,
    shafts:[
      [13,5,27,10],[28,5,36,12],[37,5,110,10],
      [gl,11,gr,R.gapFloor-1],
      [wl,11,wr,27],[1,23,wr,27],
      [rl,1,rr,10],
      [dl,11,dr,28],[ll,23,110,28],
      [ll,29,lr,46],[ll,39,115,46],
      ...lowerCut,
    ],
    steps:[
      [gl,gr,net],
      ...R.entry.treads.slice(0,-1).map((f):Span=>[rl,rr,f]),
      ...R.westShaft.treads.slice(0,-1).map((f):Span=>[wl,wr,f]),
      ...R.rightShaft.treads.slice(0,-1).map((f):Span=>[dl,dr,f]),
      ...R.lowerShaft.treads.slice(0,-1).map((f):Span=>[ll,lr,f]),
      ...lowerRim,
    ],
  },ents,{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:4,puzzleRating:2,
    note:'Чужой след над страховочной сеткой. Два настоящих пути назад, нижний дубль стоит на другом ярусе.'});
}
