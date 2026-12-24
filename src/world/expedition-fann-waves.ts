import {build} from './expedition-build';
import {FANN_WAVES_LAYOUT as W,FANN_WAVES_MASK,FANN_WAVES_ROOM} from './fann-waves';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeFannWaves(chainLink=false,sumpLink=false):RoomDef{
  const [wx,wt,wb]=W.west,[ex,et,eb]=W.east,[a,z]=W.shaft.span;
  const [l,r,f]=W.platform,[,,cf]=W.catch;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:W.start[0],y:W.start[1]},
    {type:'fannWavesTrial',x:W.control[0],y:W.control[1]},
  ];
  if(chainLink)openings.push([wx,wt,wx,wb]);
  if(sumpLink)openings.push([ex,et,ex,eb]);
  return build(FANN_WAVES_ROOM,'Смена под камнем',-32,27,[...FANN_WAVES_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[[1,5,88,10],[a,11,z,W.arena[2]-1],[a,18,28,W.arena[2]-1],[l,f,r,cf-1]],
    steps:W.shaft.treads.slice(0,-1).map((f):Span=>[a,z,f]),
  },ents,{zone:'caves',indoor:true,dark:.44,sceneryDensity:0,platformRating:7,puzzleRating:2,
    note:'У цепи можно начать и остановить два захода. Под гаснущим настилом есть настоящая страховка; верхний ход остаётся свободным.'});
}
