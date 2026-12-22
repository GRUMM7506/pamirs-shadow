import {ASHT_TRAIL_FIELD_NOTE} from '../story/expedition-asht-trail';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {ASHT_TRAIL_LAYOUT as a,ASHT_TRAIL_MASK as MASK,ASHT_TRAIL_ROOM as ROOM,ASHT_TRAIL_SECRET,veilAshtTrailFace} from './asht-trail-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
export const ASHT_TRAIL_TREADS:readonly Span[]=[
  [151,162,31],[143,149,34],[136,147,37],[130,142,40],
];
function earth(pierLink:boolean):Box[]{
  const air:readonly Box[]=[
    [157,22,pierLink?178:175,27], [151,24,163,31],
    [142,27,155,34], [135,31,149,37], [127,34,146,40],
    [113,38,138,42],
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
export function makeAshtTrail(pierLink=false):RoomDef{
  const [x,t,b]=a.trail,[l,vt,r,vb]=a.veil;
  const room=build(ROOM,'Овечья тропа',-19,-11,[...MASK],{
    piers:[],sealBoundaries:true,openings:pierLink?[[x,t,x,b]]:[],
    blocks:earth(pierLink),steps:ASHT_TRAIL_TREADS.map(s=>[...s]),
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
