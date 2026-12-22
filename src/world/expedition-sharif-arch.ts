import {SHARIF_ARCH_NOTE} from '../story/expedition-sharif-arch';
import {build} from './expedition-build';
import type {RoomDef} from './room';
import {SHARIF_ARCH_LAYOUT as A,SHARIF_ARCH_MASK as MASK,SHARIF_ARCH_ROOM as ROOM} from './sharif-arch-route';

export function makeSharifArch(resonanceLink=false):RoomDef{
  const [x,t,b]=A.resonance;
  const [l,r,f]=A.board;
  return build(ROOM,'Над сапожной',-28,17,[...MASK],{
    sealBoundaries:true,openings:resonanceLink?[[x,t,x,b]]:[],
    piers:[[1,l-1,f],[l,r-1,A.catchFloor],[r,19,f],...A.steps.map(([l,r,f]):[number,number,number]=>[l,r,f])],
    steps:[[l,r-1,f]],
    blocks:[
      [1,1,10,5],[11,1,18,4],[19,1,24,5],[25,1,37,6],
      // The unearthed fractures and both lower wings belong to later rooms.
      // There is no empty channel leading into any of the closed atlas faces.
      [A.wall,1,148,49],
    ],
  },[
    {type:'start',x:A.start[0],y:A.start[1]},
    {type:'save',x:A.save[0],y:A.save[1]},
    {type:'sign',x:A.note[0],y:A.note[1],wall:true,...SHARIF_ARCH_NOTE},
  ],{zone:'caves',indoor:true,dark:.39,sceneryDensity:0,platformRating:2,puzzleRating:1});
}
