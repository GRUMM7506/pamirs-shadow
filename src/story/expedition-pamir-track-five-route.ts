import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK04_ROOM,PAMIR_TRACK04_LAYOUT,isAuthoredPamirTrack04} from '../world/pamir-track04-route';
import {PAMIR_TRACK05_ROOM,PAMIR_TRACK05_GATE,PAMIR_TRACK05_LAYOUT as L,isAuthoredPamirTrack05} from '../world/pamir-track05-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackFourCheckpoint} from './expedition-pamir-track-four-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackFourCheckpoint>[0];
function lane(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  if(r.rows[b+1]?.[x]!=='#'||r.rows[b+1]?.[x+inward]!=='#')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===PAMIR_TRACK05_GATE;
}
export function trackFivePair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK04_ROOM&&b.id===PAMIR_TRACK05_ROOM||a.id===PAMIR_TRACK05_ROOM&&b.id===PAMIR_TRACK04_ROOM;
}
export function trackFiveLinked(four:Neighbor,five:Neighbor):boolean{
  if(!four||!five||!isAuthoredPamirTrack04(four)||!isAuthoredPamirTrack05(five))return false;
  const a=PAMIR_TRACK04_LAYOUT.future,b=L.east,dy=(five.y-four.y)*CELL_H;
  return five.x*CELL_W+b[0]+1===four.x*CELL_W+a[0]&&a[1]===b[1]+dy&&a[2]===b[2]+dy&&lane(four,a,1)&&lane(five,b,-1);
}
export function trackFiveCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackFivePair(from,to))return false;
  const prior=from.id===PAMIR_TRACK04_ROOM;
  if(!trackFiveLinked(prior?from:to,prior?to:from))return false;
  const [edge,t,b]=prior?PAMIR_TRACK04_LAYOUT.future:L.east;
  return dir===(prior?'l':'r')&&(x===edge||x===edge+(prior?-1:1))&&y>=t&&y<=b;
}
export function trackFiveGateFace(room:RoomDef,at:readonly[number,number],four:Neighbor,five:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK04_ROOM&&at[0]===PAMIR_TRACK04_LAYOUT.future[0]&&at[1]===PAMIR_TRACK04_LAYOUT.future[1])return trackFiveLinked(room,five);
  if(room.id===PAMIR_TRACK05_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return trackFiveLinked(four,room);
}
export function trackFiveGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,four:Neighbor,five:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK05_GATE||!at)return;
  const face=trackFiveGateFace(room,at,four,five);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackFiveCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor,five:Neighbor):string{
  const prior=trackFourCheckpoint(s,n,two,three,four);
  if(prior!==PAMIR_TRACK04_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK05_ROOM)||!five||!trackFiveLinked(four,five))return prior;
  const [x,y]=L.start,starts=five.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&five.rows[y-1]?.[x]==='.'&&five.rows[y]?.[x]==='.'&&
    five.rows[y+1]?.[x]==='#'?PAMIR_TRACK05_ROOM:prior;
}
