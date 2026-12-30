import {build} from './expedition-build';
import {LENS_GATE,LENS_LAYOUT as L,LENS_MASK,LENS_ROOM} from './lens-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeOpticsShaft(whistleLink=false,starLink=false):RoomDef{
  const [x,t,b]=L.whistle.lens,[l,r,y]=L.star.lens;
  const [fl,fr]=L.frame.span,car=L.cabin;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'lensShaftSignal',x:L.signal[0],y:L.signal[1]},
    {type:'lensShaftShutter',x:L.shutter[0],y:L.shutter[1]},
    {type:'platform',...car,suspended:true},
  ];
  if(whistleLink){
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:LENS_GATE,style:'shutter'});
  }
  if(starLink){
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:LENS_GATE,style:'shutter'});
  }
  return build(LENS_ROOM,'Шахта оптики',15,-17,[...LENS_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[
      [30,4,58,10],
      // A fixed wall separates the exterior drop from the service cradle.
      // Its underside opens onto the same dry landing, never into void.
      [car.x,11,car.x+car.w-1,L.cabinCatch-1],
      [fl,11,fr,L.frame.catch-1],
      [31,91,42,L.cabinCatch-1],[43,91,54,L.frame.catch-1],
      [l,L.starTreads[0][2],r,y-1],
    ],
    steps:[
      [...L.cabinTop],
      ...L.frame.boards.map((s):Span=>[...s]),
      ...L.starTreads.map((s):Span=>[...s]),
    ],
  },ents,{zone:'pamir',indoor:true,dark:.24,sceneryDensity:0,platformRating:5,puzzleRating:1});
}
