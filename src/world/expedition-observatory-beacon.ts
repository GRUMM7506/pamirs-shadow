import {STAR_BEACON_SIGNS} from '../story/expedition-observatory-beacon';
import {build} from './expedition-build';
import {observatoryShutterCheckpoint} from './expedition-observatory-shutter';
import {OBSERVATORY as O} from './observatory';
import {OBSERVATORY_BACK_GATE,OBSERVATORY_BEACON_LAYOUT as a,OBSERVATORY_BEACON_MASK as MASK,OBSERVATORY_BEACON_ROOM as ROOM,
  observatoryBackReady} from './observatory-beacon-route';
import {CELL_W,CELL_H,type RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  [1,5,18,10],[15,4,29,10],[27,2,38,10], // covered west dock, lens and viewing aperture
  [34,5,51,14],[36,12,53,21],[42,18,56,25],[46,22,58,27],
];
function stone():Box[]{
  const out:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<2*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<2*CELL_W-1&&solid(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}
export const OBSERVATORY_BEACON_TREADS:readonly Span[]=[
  [34,43,11],[39,46,14],[41,49,17],[43,51,20],[45,53,23],[47,55,26],
];
export function observatoryBeaconCheckpoint(save:Parameters<typeof observatoryShutterCheckpoint>[0]):string{
  const prior=observatoryShutterCheckpoint(save);
  // Positive legacy shutter plus recognized Leopard makes both alternate returns real;
  // an isolated beacon flag or any imported room address proves neither.
  return observatoryBackReady(save)?ROOM:prior;
}

export function makeObservatoryBeacon(galleryLink=false,watchLink=false):RoomDef{
  const [gx,gt,gb]=a.gallery, [wx,wt,wb]=a.watch;
  return build(ROOM,'Фонарь над перевалом',23,-11,[...MASK],{
    piers:[],sealBoundaries:true,
    blocks:[...stone(),[18,11,33,13],[35,15,37,16],[46,28,58,33],[57,20,58,22]],
    steps:OBSERVATORY_BEACON_TREADS.map(s=>[...s]),
    openings:[...(galleryLink?[[gx,gt,gx,gb] as Box]:[]),...(watchLink?[[wx,wt,wx,wb] as Box]:[])],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'observatory',x:a.lens[0],y:a.lens[1],part:'beacon'},
    {type:'sign',x:a.lookout[0],y:a.lookout[1],wall:true,...STAR_BEACON_SIGNS.window},
    ...(galleryLink?[{type:'gate',x:gx,y:gt,h:gb-gt+1,flag:O.shutter,style:'shutter'}]:[]),
    ...(watchLink?[{type:'gate',x:wx,y:wt,h:wb-wt+1,flag:OBSERVATORY_BACK_GATE,style:'shutter'}]:[]),
  ],{
    zone:'pamir',indoor:false,dark:.24,wind:0,sceneryDensity:0,platformRating:5,puzzleRating:2,
    note:'Линза на сухом камне; спуск по скобам возвращает в Тыл дозора.',
  });
}
