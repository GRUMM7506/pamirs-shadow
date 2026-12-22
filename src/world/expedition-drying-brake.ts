import {build} from './expedition-build';
import {BRAKE_CANYON_GATE,BRAKE_DRYING_GATE,BRAKE_LAYOUT as B,BRAKE_MASK,BRAKE_ROOM} from './brake-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
export function makeDryingBrake(ribsLink=false,dryingLink=false):RoomDef{
  const [rl,rr,ry]=B.ribs.brake,[dx,dt,db]=B.drying.brake;
  const [nl,nr]=B.north.span,[sl,sr]=B.steps.span,[ll,lr]=B.ladder.span;
  const openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:B.start[0],y:B.start[1]},
    {type:'dryerBelt',x:B.belt[0],y:B.belt[1]},
    {type:'dryerGear',x:B.gear[0],y:B.gear[1]},
    {type:'dryerLadder',x:ll,y:B.ladder.treads.at(-1)!},
  ];
  if(ribsLink){
    openings.push([rl,ry,rr,ry]);
    ents.push({type:'gate',x:rl,y:ry,w:rr-rl+1,h:1,flag:BRAKE_CANYON_GATE,style:'shutter'});
  }
  if(dryingLink){
    openings.push([dx,dt,dx,db]);
    ents.push({type:'gate',x:dx,y:dt,w:1,h:db-dt+1,flag:BRAKE_DRYING_GATE,style:'shutter'});
  }
  return build(BRAKE_ROOM,'Тяга сушильни',6,-20,[...BRAKE_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[
      [nl,1,nr,8],[17,4,28,8],[29,5,40,10],[41,6,42,13],
      [sl,6,sr,27],[47,7,53,13],[31,23,53,27],
      // The folding auxiliary ladder adds rungs inside this clear shaft.
      // The main staged descent at the eastern side is always available.
      [ll,11,lr,27],
    ],
    steps:[
      ...B.north.treads.map((y):[number,number,number]=>[nl,nr,y]),
      ...B.steps.treads.map((y):[number,number,number]=>[sl,sr,y]),
      [ll,lr,B.ladder.top],
    ],
  },ents,{zone:'varzob',indoor:true,dark:.36,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
