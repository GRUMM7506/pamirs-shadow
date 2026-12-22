import {ASHT_TRAIL_FIELD_NOTE} from '../story/expedition-asht-trail';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {ASHT_TRAIL_LAYOUT as a,ASHT_TRAIL_MASK as MASK,ASHT_TRAIL_ROOM as ROOM,ASHT_TRAIL_SECRET,veilAshtTrailFace} from './asht-trail-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
export const ASHT_TRAIL_TREADS:readonly Span[]=[
  [151,162,31],[143,149,34],[136,147,37],[130,142,40],
];
// Built only with the actual Pasture connection: staggered cuts in the rock,
// not a sequence of detached platforms or a new false mouth.
export const ASHT_TRAIL_WEST_ROCK:readonly Span[]=[
  [1,17,28],[18,35,31],[36,53,29],[54,70,26],[71,91,28],
  [92,95,31],[96,99,34],[100,103,37],[104,107,40],[108,112,43],
];
function earth(pierLink:boolean,pastureLink:boolean):Box[]{
  const air:readonly Box[]=[
    [157,22,pierLink?178:175,27], [151,24,163,31],
    [142,27,155,34], [135,31,149,37], [127,34,146,40],
    [113,38,138,42],
    ...(pastureLink?([
      [1,22,22,30],[16,25,42,30],[32,22,60,28],[50,20,76,27],
      [68,22,94,30],[90,25,102,36],[95,31,110,39],[102,35,119,42],
    ] as Box[]):[]),
  ];
  const rock:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<6*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<6*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeAshtTrail(pierLink=false,pastureLink=false):RoomDef{
  const [x,t,b]=a.trail,[l,vt,r,vb]=a.veil,[west,wt,wb]=a.pasture;
  const room=build(ROOM,'Овечья тропа',-19,-11,[...MASK],{
    piers:[],sealBoundaries:true,openings:[...(pierLink?[[x,t,x,b] as Box]:[]),...(pastureLink?[[west,wt,west,wb] as Box]:[])],
    blocks:[...earth(pierLink,pastureLink),...(pastureLink?ASHT_TRAIL_WEST_ROCK.map(([l,r,y]):Box=>[l,y,r,Math.max(y,r<=89?33:42)]):[])],steps:ASHT_TRAIL_TREADS.map(s=>[...s]),
    pockets:pierLink?[[...a.veil]]:[],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:a.note[0],y:a.note[1],wall:true,...ASHT_TRAIL_FIELD_NOTE},
    ...(pierLink?[{type:'secret',x:l,y:vt,w:r-l+1,h:vb-vt+1,key:ASHT_TRAIL_SECRET,concealSense:true}]:[]),
    ...a.sheep.map(([x,y])=>({type:'sheep',x,y})),
    {type:'lamb',x:a.lamb[0],y:a.lamb[1],id:'trail'},
  ],{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:3,puzzleRating:1,
    note:'Два уступа спускаются к стаду. На нижней сухой террасе слышно ягнёнка.'});
  if(pierLink)veilAshtTrailFace(room.rows,a.trail);
  return room;
}
