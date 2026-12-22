import {build} from './expedition-build';
import {UPPER_PIER_NET} from './expedition-upper-pier';
import {SPY_ROOM,SPY_MASK,SPY_LAYOUT as S} from './spy-route';
import type {RoomDef} from './room';

export function makeSpy(beachLink=false):RoomDef{
  const [x,t,b]=S.beach.spy;
  const air=([l,r,f]:readonly [number,number,number],roof:number):[number,number,number,number]=>[l,roof,r,f-1];
  return build(SPY_ROOM,'Глазок Ситоры',-9,-14,[...SPY_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,
    openings:beachLink?[[x,t,x,b]]:[],
    shafts:[
      air(S.east,5),air(S.eastStep,5),[41,5,41,11],
      air(S.catch,3),air(S.west,3),air(S.lensFloor,5),
    ],
    // One real bridge rests between two stone ends, with a shallow dry
    // catch if the jump is mistimed. The catch can be left without a skill.
    steps:[[...S.bridge]],
  },[
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'spyLens',x:S.lens[0],y:S.lens[1]},
    ...(beachLink?[{type:'gate',x,y:t,w:1,h:b-t+1,flag:UPPER_PIER_NET,style:'shutter'}]:[]),
  ],{zone:'lake',indoor:true,dark:.26,sceneryDensity:0,platformRating:3,puzzleRating:1});
}
