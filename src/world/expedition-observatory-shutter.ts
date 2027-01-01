import {PAMIR_COPPER_ENTRY_GATE,PAMIR_COPPER_LAYOUT as C} from './copper-route';
import {STAR_SHUTTER_SIGNS} from '../story/expedition-observatory-shutter';
import {OBSERVATORY as O} from './observatory';
import {build} from './expedition-build';
import {OBSERVATORY_EAVES_ROOM,observatoryEavesCheckpoint} from './expedition-observatory-eaves';
import {OBSERVATORY_SHUTTER_LAYOUT as a,OBSERVATORY_SHUTTER_MASK as MASK,OBSERVATORY_SHUTTER_ROOM as ROOM} from './observatory-shutter-route';
import {CELL_H,CELL_W,type RoomDef} from './room';

export function observatoryShutterCheckpoint(save:Parameters<typeof observatoryEavesCheckpoint>[0]):string{
  const prior=observatoryEavesCheckpoint(save);
  return prior===OBSERVATORY_EAVES_ROOM?ROOM:prior;
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  [1,20,25,27], [23,21,33,27], // arrival and stone abutment
  [30,17,44,24], [36,21,51,24], // dry working floor under the windbreak
  [43,6,54,21], [51,5,65,18], [56,4,73,10],
];
export const OBSERVATORY_SHUTTER_TREADS:readonly Span[]=[
  [26,32,27], [44,47,22], [48,53,18], [53,57,15], [56,61,12], [60,65,11],
];
function stone(beaconLink:boolean,copperLink:boolean):Box[]{
  const chambers=[...air,...(beaconLink?[[74,5,88,10] as Box]:[]),...(copperLink?[[13,28,16,32] as Box]:[])];
  const out:Box[]=[];
  for(let y=1;y<MASK.length*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !chambers.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}
const [ex,t,b]=a.eaves;
const [bx,bt,bb]=a.beacon;
export function makeObservatoryShutter(beaconLink=false,copperLink=false):RoomDef{return build(ROOM,'Галерея ставни',20,-11,[...MASK],{
  piers:[],sealBoundaries:true,
  blocks:[
    ...stone(beaconLink,copperLink),[32,26,32,29], [33,25,45,29], // seated winch foundation
    [47,21,51,23], // the actual stone apron beneath the vane
    [61,13,73,14], [66,11,73,12], // stone cliff lookout, not a loose isolated ledge
    [32,17,41,18], // real windbreak above the control
    [61,15,65,15],[47,24,51,24], // no crawl slits under the lookout and the apron
  ],
  steps:[...OBSERVATORY_SHUTTER_TREADS.map((row):Span=>[...row]),...(copperLink?C.shutterTreads.map((f):Span=>[13,16,f]):[])],
  openings:[[ex,t,ex,b],...(beaconLink?[[bx,bt,bx,bb] as Box]:[]),...(copperLink?[[13,33,16,33] as Box]:[])],
},[
  {type:'start',x:a.start[0],y:a.start[1]},
  {type:'observatory',part:'shutter',x:a.station[0],y:a.station[1]},
  {type:'sign',x:27,y:26,wall:true,...STAR_SHUTTER_SIGNS.approach},
  {type:'sign',x:70,y:10,wall:true,...STAR_SHUTTER_SIGNS.overlook},
  ...(copperLink?[{type:'gate',x:C.shutter[0],y:C.shutter[2],w:4,h:1,flag:PAMIR_COPPER_ENTRY_GATE,style:'stone'}]:[]),
  ...(beaconLink?[{type:'gate',x:bx,y:bt,h:bb-bt+1,flag:O.shutter,style:'shutter'}]:[]),
],{
  zone:'pamir',wind:-.43,sceneryDensity:0,platformRating:6,puzzleRating:2,
  note:'Под свесом ветер не мешает у станка; возврат по сухому настилу.',
});}

export const observatoryShutter=makeObservatoryShutter(true);
