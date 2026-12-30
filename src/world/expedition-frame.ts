import {CHALK_GATE,CHALK_LAYOUT as C} from './chalk-route';
import {build} from './expedition-build';
import {FRAME_GATE,FRAME_LAYOUT as F,FRAME_MASK,FRAME_ROOM} from './frame-route';
import type {EntDef,RoomDef} from './room';
import {UNDER_NEGATIVE_EXIT_GATE,UNDER_NEGATIVE_LAYOUT as N} from './negative-route';
import {UNDER_LAMP_GATE,UNDER_LAMP_LAYOUT as L} from './under-lamp-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeFrame(hallLink=false,chalkLink=false,lampLink=false,negativeLink=false):RoomDef{
  const [l,r,y]=F.frame,[a,b,f]=F.gap,[cx,ct,cb]=C.frame;
  const ents:EntDef[]=[{type:'start',x:F.start[0],y:F.start[1]},
    {type:'frameView',x:F.view[0],y:F.view[1]}];
  if(hallLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:FRAME_GATE,style:'stone'});
  if(chalkLink)ents.push({type:'gate',x:cx,y:ct,w:1,h:cb-ct+1,flag:CHALK_GATE,style:'stone'});
  const [ll,lr,ly]=L.frame;
  if(lampLink)ents.push({type:'gate',x:ll,y:ly,w:lr-ll+1,h:1,flag:UNDER_LAMP_GATE,style:'stone'});
  if(negativeLink)ents.push({type:'gate',x:N.frame[0],y:N.frame[1],w:1,h:5,flag:UNDER_NEGATIVE_EXIT_GATE,style:'stone'});
  const lampOpenings:Box[]=lampLink?[[ll,ly,lr,ly]]:[];
  const lampCut:Box[]=lampLink?[[ll,47,lr,ly-1]]:[];
  const lampDeck:Span[]=lampLink?[[ll,lr,47]]:[];
  return build(FRAME_ROOM,'Съёмочная рама',-12,22,[...FRAME_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,
    openings:[...(hallLink?[[l,y,r,y]] as Box[]:[]),...(chalkLink?[[cx,ct,cx,cb]] as Box[]:[]),...lampOpenings,...(negativeLink?[[30,6,30,10] as Box]:[])],
    shafts:[
      ...(hallLink?[[l,1,r,10]] as Box[]:[]),[43,5,92,10],...(negativeLink?[[31,6,42,10] as Box]:[]),
      [51,11,54,27],[51,23,84,27],
      ...(chalkLink?[[85,ct,88,cb]] as Box[]:[]),
      [a,28,b,f-1],
      [73,28,76,46],[35,39,90,46],...lampCut,
    ],
    // The lowest support of each stair is real stone; only the deliberate
    // descents through the upper floors and their suspended treads are open.
    steps:[
      ...(hallLink?F.entry.treads.slice(0,-1).map((v):Span=>[l,r,v]):[]),
      [51,54,11],...F.first.treads.slice(0,-1).map((v):Span=>[51,54,v]),
      [73,76,28],...F.lower.treads.slice(0,-1).map((v):Span=>[73,76,v]),...lampDeck,
    ],
  },ents,{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:3,puzzleRating:2,
    note:'Два яруса одной рамы. Под широким пролётом сухая страховка, обратно — по настоящим кромкам.'});
}
