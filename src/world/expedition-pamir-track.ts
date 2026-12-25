import {PAMIR_ROPE_GATE,PAMIR_ROPE_LAYOUT as R} from './pamir-rope-route';
import {PAMIR_TRACK02_GATE,PAMIR_TRACK02_LAYOUT as N} from './pamir-track02-route';
import {build} from './expedition-build';
import {PAMIR_TRACK_GATE,PAMIR_TRACK_LAYOUT as L,PAMIR_TRACK_MASK,PAMIR_TRACK_ROOM} from './pamir-track-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makePamirTrack(backLink=false,track02Link=false,ropeLink=false):RoomDef{
  const [x,t,b]=L.west,[sl,sr]=L.shaft.span;
  const openings:Box[]=backLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'pamirTrackTrial',x:L.control[0],y:L.control[1]},
    {type:'cloth',kind:'kishlak',x:35,y:4,w:5},
    {type:'sign',x:L.lookout[0],y:L.lookout[1],wall:true,
      text:'Пока снег летит с полозьев назад, сани тянут вперёд. На повороте след обрывается.',
      textTg:'То барф аз лағжонакҳои чана ба қафо мепарад, чана пеш меравад. Дар гардиш из канда мешавад.',
      textEn:'While snow flies back from the runners, the sled pulls forward. At the turn, the track breaks.'},
  ];
  if(backLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_TRACK_GATE,style:'stone'});
  const [nx,nt,nb]=N.prior;
  if(track02Link){
    openings.push([nx,nt,nx,nb]);
    ents.push({type:'gate',x:nx,y:nt,w:1,h:nb-nt+1,flag:PAMIR_TRACK02_GATE,style:'stone'});
  }
  if(ropeLink){openings.push([13,50,16,50]);ents.push({type:'gate',x:13,y:50,w:4,h:1,flag:PAMIR_ROPE_GATE,style:'stone'});}
  return build(PAMIR_TRACK_ROOM,'Отрыв от саней',28,-15,[...PAMIR_TRACK_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[[1,5,30,10],[31,2,49,7],[sl,11,sr,42],[10,35,18,42],...(ropeLink?[[13,44,16,49] as Box]:[]),[19,35,40,49],[41,35,56,39],[41,43,44,49],[45,40,50,49],...(track02Link?[[57,35,58,44],[56,41,56,42]] as Box[]:[])],
    blocks:track02Link?[[57,43,57,43]]:[],
    steps:[...(ropeLink?R.oldLowerSteps.map((s):Span=>[...s]):[]),...L.shaft.treads.slice(0,-1).map((f):Span=>[sl,sr,f]),[...L.net],[...L.recovery]],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:8,puzzleRating:1,
    note:'Полозья набирают ход перед разворотом. Под ними настоящая сетка; к рычагу можно вернуться по короткой страховочной ступени.'});
}
