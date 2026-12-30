import {EMPTY_NEST_GATE,EMPTY_NEST_LAYOUT} from './empty-nest-route';
import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {SPLIT_GATE,SPLIT_LAYOUT as S,SPLIT_MASK,SPLIT_ROOM} from './split-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export const SPLIT_NEST_TREADS=[10,13,16,19,22,25] as const;

export function makeSplitChannels(reedLink=false,nestLink=false):RoomDef{
  const [l,r,y]=S.reed.split,[sl,sr]=S.shaft.span,[fl,fr,f]=S.floor;
  const {left,right,row}=S.shallows;
  const openings:Box[]=reedLink?[[l,y,r,y]]:[];
  const [nx,nt,nb]=EMPTY_NEST_LAYOUT.split.split;
  const ents:EntDef[]=[
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'splitShoreMark',x:S.shoreMark[0],y:S.shoreMark[1]},
    {type:'splitRootCurrent',x:left,y:row,w:right-left+1,h:1},
  ];
  if(reedLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:SPLIT_GATE,style:'shutter'});
  if(nestLink){
    openings.push([nx,nt,nx,nb]);
    ents.push({type:'gate',x:nx,y:nt,w:1,h:nb-nt+1,flag:EMPTY_NEST_GATE,style:'shutter'});
  }
  return build(SPLIT_ROOM,'Между протоками',20,15,[...SPLIT_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[[sl,1,sr,f-1],[77,4,85,7],[fl,17,fr,f-1],
      // Travel across the occupied upper row, then down its western leg.
      // No virtual walk through the absent middle cell below.
      ...(nestLink?[
        [59,4,72,7],[43,3,58,9],[24,5,42,11],[13,6,23,10],[7,5,12,9],
        [8,10,11,27],[1,20,11,27],
      ] as Box[]:[])],
    steps:[...S.shaft.treads.map((z):Span=>[sl,sr,z]),...S.boards.map((z):Span=>[...z]),
      ...(nestLink?SPLIT_NEST_TREADS.map((z):Span=>[8,11,z]):[])],
    water:[[left,row,right,row]],
  },ents,{zone:'tugai',indoor:true,dark:.15,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
