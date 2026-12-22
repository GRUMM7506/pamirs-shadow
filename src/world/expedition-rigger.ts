import {RIGGER_NOTE} from '../story/expedition-rigger';
import {build} from './expedition-build';
import {RIGGER_ROOM,RIGGER_MASK,RIGGER_LAYOUT as R} from './rigger-route';
import type {RoomDef} from './room';

export function makeRigger(crownLink=false):RoomDef{
  const [l,r,y]=R.crown.rigger,[ll,lr,lf]=R.landing,[bl,br,bf]=R.bay;
  return build(RIGGER_ROOM,'Будка вязальщицы',-17,-15,[...RIGGER_MASK],{
    piers:[[1,28,1]],sealBoundaries:true,
    openings:crownLink?[[l,y,r,y]]:[],
    shafts:[[l,1,r,lf-1],[ll,12,lr,lf-1],[bl,11,br,bf-1]],
    steps:R.treads.map(f=>[l,r,f]),
  },[
    {type:'start',x:R.start[0],y:R.start[1]},
    {type:'riggerKnot',x:R.knot[0],y:R.knot[1]},
    {type:'sign',x:R.note[0],y:R.note[1],wall:true,...RIGGER_NOTE},
  ],{zone:'lake',indoor:true,dark:.25,sceneryDensity:0,platformRating:2,puzzleRating:1});
}
