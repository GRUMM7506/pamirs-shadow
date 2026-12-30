import {build} from './expedition-build';
import {STEP_LAYOUT as S,STEP_MASK,STEP_ROCK_GATE,STEP_ROOM,STEP_SPUR_GATE} from './salt-step-route';
import {SATCHEL_GATE,SATCHEL_LAYOUT} from './satchel-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeSaltStep(spurLink=false,rockLink=false,satchelLink=false):RoomDef{
  const [sx,st,sb]=S.spur.step,[rl,rr,ry]=S.rock.step;
  const [sl,sr,sf]=S.slick,[tl,tr]=S.travel.shaft;
  const [gx,gt,gb]=SATCHEL_LAYOUT.step,{shaft:[ul,ur],treads,mouth}=SATCHEL_LAYOUT.stepSpine;
  const openings:Box[]=[];
  const ents:EntDef[]=[{type:'start',x:S.start[0],y:S.start[1]},
    {type:'saltStudy',x:S.study[0],y:S.study[1]}];
  if(spurLink){
    openings.push([sx,st,sx,sb]);
    ents.push({type:'gate',x:sx,y:st,w:1,h:sb-st+1,flag:STEP_SPUR_GATE,style:'stone'});
  }
  if(rockLink){
    openings.push([rl,ry,rr,ry]);
    ents.push({type:'gate',x:rl,y:ry,w:rr-rl+1,h:1,flag:STEP_ROCK_GATE,style:'stone'});
  }
  if(satchelLink){
    openings.push([gx,gt,gx,gb]);
    ents.push({type:'gate',x:gx,y:gt,w:1,h:gb-gt+1,flag:SATCHEL_GATE,style:'stone'});
  }
  const room=build(STEP_ROOM,'Соляная ступень',-33,-16,[...STEP_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[
      [29,40,88,44], // Independent broad, dry route from the base of the Spur
      [9,37,31,46], // Glazed lip high above the rough fall-catching floor
      [49,37,62,39],[72,38,83,39], // Broken salt pockets above the supported walking bank
      ...(rockLink?[[tl,45,tr,66] as Box]:[]),
      ...(satchelLink?[[...mouth],[ul,11,ur,43]] as Box[]:[]),
    ],
    blocks:[
      [S.rough[0],S.rough[2],S.rough[1],S.rough[2]],
      [32,45,42,46],
    ],
    steps:[
      [...S.saltFoot],[29,31,45],
      ...(rockLink?S.travel.treads.map((f):Span=>[tl,tr,f]):[]),
      ...(satchelLink?treads.map((f):Span=>[ul,ur,f]):[]),
    ],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:5,puzzleRating:2});
  const lip=room.rows[sf]!;
  room.rows[sf]=lip.slice(0,sl)+'I'.repeat(sr-sl+1)+lip.slice(sr+1);
  return room;
}
