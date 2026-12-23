import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {SPLIT_GATE,SPLIT_LAYOUT as S,SPLIT_MASK,SPLIT_ROOM} from './split-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeSplitChannels(reedLink=false):RoomDef{
  const [l,r,y]=S.reed.split,[sl,sr]=S.shaft.span,[fl,fr,f]=S.floor;
  const {left,right,row}=S.shallows;
  const openings:Box[]=reedLink?[[l,y,r,y]]:[];
  const ents:EntDef[]=[
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'splitShoreMark',x:S.shoreMark[0],y:S.shoreMark[1]},
    {type:'splitRootCurrent',x:left,y:row,w:right-left+1,h:1},
  ];
  if(reedLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:SPLIT_GATE,style:'shutter'});
  return build(SPLIT_ROOM,'Между протоками',20,15,[...SPLIT_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[[sl,1,sr,f-1],[77,4,85,7],[fl,17,fr,f-1]],
    steps:[...S.shaft.treads.map((z):Span=>[sl,sr,z]),...S.boards.map((z):Span=>[...z])],
    water:[[left,row,right,row]],
  },ents,{zone:'tugai',indoor:true,dark:.15,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
