import {build} from './expedition-build';
import {FANN_CHAIN_LAYOUT as C,FANN_CHAIN_MASK,FANN_CHAIN_ROOM} from './fann-chain';
import type {EntDef,RoomDef} from './room';
import {FANN_WAVES_LAYOUT as W} from './fann-waves';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeFannChain(bucketLink=false,wavesLink=false):RoomDef{
  const [x,t,b]=C.east,[a,z]=C.shaft.span;
  const ents:EntDef[]=[
    {type:'start',x:C.start[0],y:C.start[1]},
    {type:'fannChainTrial',x:C.control[0],y:C.control[1]},
  ];
  const openings:Box[]=bucketLink?[[x,t,x,b]]:[];
  const [wx,wt,wb]=W.chain;
  if(wavesLink)openings.push([wx,wt,wx,wb]);
  return build(FANN_CHAIN_ROOM,'Цепь чужой смены',-34,24,[...FANN_CHAIN_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,
    openings,
    shafts:[[8,5,58,10],[a,11,z,C.lowerFloor-1],[a,54,58,C.lowerFloor-1]],
    steps:C.shaft.treads.map(([l,r,f]):Span=>[l,r,f]),
    blocks:C.landings.map(([l,r,f]):Box=>[l,f,r,f]),
    water:[[...C.damp]],
  },ents,{zone:'caves',indoor:true,dark:.43,sceneryDensity:.005,platformRating:3,puzzleRating:2,
    note:'Три пролёта аварийной лестницы. На нижнем настиле — противовес на направляющей и звено, которое можно прочитать у сухого края.'});
}
