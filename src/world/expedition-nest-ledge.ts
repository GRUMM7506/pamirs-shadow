import {build} from './expedition-build';
import {LOW_BRAKE_GATE,LOW_EAGLE_GATE,LOW_LAYOUT as L,LOW_MASK,LOW_ROOM,LOW_VANE_GATE} from './low-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeNestLedge(brakeLink=false,vaneLink=false,eagleLink=false):RoomDef{
  const openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'nestLedgeLantern',x:L.lantern[0],y:L.lantern[1]},
    {type:'platform',...L.upper,suspended:true},
    {type:'platform',...L.lower,suspended:true},
  ];
  for(const [linked,[l,r,y],flag] of [
    [brakeLink,L.brake.low,LOW_BRAKE_GATE],
    [vaneLink,L.vane.low,LOW_VANE_GATE],
    [eagleLink,L.eagle.low,LOW_EAGLE_GATE],
  ] as const){
    if(!linked)continue;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag,style:'shutter'});
  }
  const [nl,nr]=L.north.left,[el,er]=L.north.right,[sl,sr]=L.lowerSteps.span;
  const [tl,tr,tf]=L.lanternTread;
  return build(LOW_ROOM,'Уступ над гнездом',7,-16,[...LOW_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[
      [nl,1,nr,10],[el,1,er,10],[8,5,52,10],
      [L.upper.x,11,L.upper.x+L.upper.w-1,L.upperCatch-1],
      [43,57,55,61],
      [L.lower.x,62,L.lower.x+L.lower.w-1,L.lowerCatch-1],
      [11,109,45,113],[54,108,55,112],
      [sl,114,sr,134],
      [tl,tf,tr,L.lanternCatch[2]-1],[18,118,18,124],
    ],
    steps:[
      ...L.north.treads.flatMap(f=>[[nl,nr,f],[el,er,f]] as Span[]),
      [...L.upperTread],[...L.lowerTread],[...L.lanternTread],
      ...L.lowerSteps.treads.map((f):Span=>[sl,sr,f]),
    ],
  },ents,{zone:'varzob',indoor:true,dark:.29,sceneryDensity:0,platformRating:4,puzzleRating:1});
}
