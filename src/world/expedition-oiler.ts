import {OILER_NOTE} from '../story/expedition-oiler';
import {build} from './expedition-build';
import {OILER_ROOM,OILER_MASK,OILER_LAYOUT as O} from './oiler-route';
import type {RoomDef} from './room';

export function makeOiler(liftLink=false):RoomDef{
  const [l,r,y]=O.lift.oiler,[wl,wr,f]=O.workFloor;
  return build(OILER_ROOM,'Маслёнка',-35,11,[...OILER_MASK],{
    sealBoundaries:true,piers:[[1,58,1]],
    openings:liftLink?[[l,y,r,y]]:[],
    shafts:[[l,1,r,O.treads.at(-1)!],[8,9,wl-1,O.arrivalFloor-1],[wl,8,wr,f-1]],
    steps:O.treads.map(t=>[l,r,t]),
  },[
    {type:'start',x:O.start[0],y:O.start[1]},
    {type:'fannOiler',x:O.bench[0],y:O.bench[1]},
    {type:'sign',x:O.note[0],y:O.note[1],wall:true,...OILER_NOTE},
  ],{zone:'caves',indoor:true,dark:.39,sceneryDensity:0,platformRating:2,puzzleRating:1});
}
