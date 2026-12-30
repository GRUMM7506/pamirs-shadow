import {build} from './expedition-build';
import {CHALK_LAYOUT as C,CHALK_GATE,CHALK_MASK,CHALK_ROOM} from './chalk-route';
import type {EntDef,RoomDef} from './room';
import {RETAKE_LAYOUT as R,RETAKE_CHALK_GATE} from './retake-route';
import {UNDER_CUT_GATE,UNDER_CUT_LAYOUT as U} from './under-cut-route';

type Span=[number,number,number];
export function makeChalk(frameLink=false,retakeLink=false,cutLink=false):RoomDef{
  const [x,t,b]=C.chalk,[l,r]=C.shaft.span,[a,z,f]=C.gap;
  const [ex,et,eb]=R.chalk;
  const openings:[number,number,number,number][]=frameLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[{type:'start',x:C.start[0],y:C.start[1]},
    {type:'chalkEcho',x:C.observer[0],y:C.observer[1]}];
  if(frameLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:CHALK_GATE,style:'stone'});
  if(retakeLink){openings.push([ex,et,ex,eb]);ents.push({type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:RETAKE_CHALK_GATE,style:'stone'});}
  const [cl,cr,cy]=U.chalk;
  if(cutLink){openings.push([cl,cy,cr,cy]);ents.push({type:'gate',x:cl,y:cy,w:cr-cl+1,h:1,flag:UNDER_CUT_GATE,style:'stone'});}
  const cutDeck:Span[]=cutLink?[[cl,cr,cy-1]]:[];
  return build(CHALK_ROOM,'Меловая кулиса',-9,23,[...CHALK_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,
    openings,
    shafts:[
      [1,5,22,10],[23,5,47,12],[48,5,70,10],
      ...(retakeLink?[[71,6,88,10] as const]:[]).map(([a,t,b,y]):[number,number,number,number]=>[a,t,b,y]),
      [l,11,r,28],[62,22,86,28],
      [a,29,z,f-1],
    ],
    steps:[[l,r,11],...C.shaft.treads.slice(0,-1).map((v):Span=>[l,r,v]),...cutDeck],
  },ents,{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:4,puzzleRating:3,
    note:'Разные настилы слышатся по-разному. Под разрывом сухая страховка, возврат по прежним опорам.'});
}
