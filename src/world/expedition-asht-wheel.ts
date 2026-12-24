import {build} from './expedition-build';
import {ASHT_WHEEL_GATE,ASHT_WHEEL_LAYOUT as L,ASHT_WHEEL_MASK,ASHT_WHEEL_ROOM} from './asht-wheel-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
type Box=[number,number,number,number];

export function makeAshtWheel(shearsLink=false,spurLink=false):RoomDef{
  const [rl,rr,ry]=L.roof,[bl,br,by]=L.bottom;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'ashtWheelTrial',x:L.control[0],y:L.control[1]},
  ];
  if(shearsLink){
    openings.push([rl,ry,rr,ry]);
    ents.push({type:'gate',x:rl,y:ry,w:rr-rl+1,h:1,flag:ASHT_WHEEL_GATE,style:'shutter'});
  }
  if(spurLink){
    openings.push([bl,by,br,by]);
    ents.push({type:'gate',x:bl,y:by,w:br-bl+1,h:1,flag:ASHT_WHEEL_GATE,style:'shutter'});
  }
  return build(ASHT_WHEEL_ROOM,'Ось кочевья',-29,-18,[...ASHT_WHEEL_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[[12,1,17,11],[2,5,57,11],[43,12,46,15],[58,3,86,8],[64,9,77,14]],
    steps:[
      ...L.roofShaft.treads.slice(0,-1).map((f):Span=>[L.roofShaft.span[0],L.roofShaft.span[1],f]),
      ...L.floorShaft.treads.slice(0,-1).map((f):Span=>[L.floorShaft.span[0],L.floorShaft.span[1],f]),
      [...L.recovery],
    ],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:5,puzzleRating:2,
    note:'У жерди — подвижный мосток. Внизу сухая страховка; путь между площадкой стригаля и гребнем свободен.'});
}
