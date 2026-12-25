import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK03_ROOM,PAMIR_TRACK03_LAYOUT,isAuthoredPamirTrack03} from '../world/pamir-track03-route';
import {PAMIR_TRACK04_ROOM,PAMIR_TRACK04_GATE,PAMIR_TRACK04_LAYOUT as L,isAuthoredPamirTrack04} from '../world/pamir-track04-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackThreeCheckpoint} from './expedition-pamir-track-three-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackThreeCheckpoint>[0];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===PAMIR_TRACK04_GATE;
}
export function trackFourPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK03_ROOM&&b.id===PAMIR_TRACK04_ROOM||a.id===PAMIR_TRACK04_ROOM&&b.id===PAMIR_TRACK03_ROOM;
}
export function trackFourLinked(three:Neighbor,four:Neighbor):boolean{
  if(!three||!four||!isAuthoredPamirTrack03(three)||!isAuthoredPamirTrack04(four))return false;
  const a=PAMIR_TRACK03_LAYOUT.future,b=L.roof;
  return three.x*CELL_W+a[0]===four.x*CELL_W+b[0]&&three.y*CELL_H+a[2]+1===four.y*CELL_H+b[2]&&
    a[1]-a[0]===b[1]-b[0]&&hatch(three,a,-1,'=')&&hatch(four,b,1);
}
export function trackFourCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackFourPair(from,to))return false;
  const prior=from.id===PAMIR_TRACK03_ROOM;
  if(!trackFourLinked(prior?from:to,prior?to:from))return false;
  const [l,r,edge]=prior?PAMIR_TRACK03_LAYOUT.future:L.roof;
  return dir===(prior?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(prior?1:-1));
}
export function trackFourGateFace(room:RoomDef,at:readonly[number,number],three:Neighbor,four:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK03_ROOM&&at[0]===PAMIR_TRACK03_LAYOUT.future[0]&&at[1]===PAMIR_TRACK03_LAYOUT.future[2])return trackFourLinked(room,four);
  if(room.id===PAMIR_TRACK04_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return trackFourLinked(three,room);
}
export function trackFourGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,three:Neighbor,four:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK04_GATE||!at)return;
  const face=trackFourGateFace(room,at,three,four);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackFourCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor):string{
  const prior=trackThreeCheckpoint(s,n,two,three);
  if(prior!==PAMIR_TRACK03_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK04_ROOM)||!four||!trackFourLinked(three,four))return prior;
  const [x,y]=L.start,starts=four.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&four.rows[y-1]?.[x]==='.'&&four.rows[y]?.[x]==='.'&&
    four.rows[y+1]?.[x]==='#'?PAMIR_TRACK04_ROOM:prior;
}
