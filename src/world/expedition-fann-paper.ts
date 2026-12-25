import {build} from './expedition-build';
import {FANN_PAPER_ROOM,FANN_PAPER_MASK,FANN_PAPER_ENTRY_GATE,FANN_PAPER_EXIT_GATE,FANN_PAPER_LAYOUT as L} from './paper-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeFannPaper(caveLink=false,ledgerLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'fannPaperTrial',x:L.control[0],y:L.control[1]},
 ];
 if(caveLink)ents.push({type:'gate',x:13,y:33,w:4,h:1,flag:FANN_PAPER_ENTRY_GATE,style:'stone'});
 if(ledgerLink)ents.push({type:'gate',x:59,y:6,w:1,h:5,flag:FANN_PAPER_EXIT_GATE,style:'stone'});
 return build(FANN_PAPER_ROOM,'Шов переписчика',-17,8,[...FANN_PAPER_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[4,5,58,10],[13,6,16,32],[4,25,25,28]],
  blocks:[[...L.seamSupport]],
  steps:L.shaftTreads.map((f):Span=>[13,16,f]),
  openings:[...(caveLink?[[13,33,16,33] as Box]:[]),...(ledgerLink?[[59,6,59,10] as Box]:[])],
 },ents,{zone:'caves',secret:true,indoor:true,dark:.4,sceneryDensity:0,platformRating:3,puzzleRating:4,
 note:'Непогасший огонь на шве, чистая кромка листа и нижний засов; у двух смен остаются разные следы.'});
}
