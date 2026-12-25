import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK07_ROOM,PAMIR_TRACK07_LAYOUT,isAuthoredPamirTrack07} from '../world/pamir-track07-route';
import {PAMIR_TRACK08_ROOM,PAMIR_TRACK08_GATE,PAMIR_TRACK08_LAYOUT as L,isAuthoredPamirTrack08} from '../world/pamir-track08-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackSevenCheckpoint} from './expedition-pamir-track-seven-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackSevenCheckpoint>[0];
function lane(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  if(r.rows[b+1]?.[x]!=='#'||r.rows[b+1]?.[x+inward]!=='#')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===PAMIR_TRACK08_GATE;
}
export function trackEightPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK07_ROOM&&b.id===PAMIR_TRACK08_ROOM||a.id===PAMIR_TRACK08_ROOM&&b.id===PAMIR_TRACK07_ROOM;
}
export function trackEightLinked(seven:Neighbor,eight:Neighbor):boolean{
  if(!seven||!eight||!isAuthoredPamirTrack07(seven)||!isAuthoredPamirTrack08(eight))return false;
  const a=PAMIR_TRACK07_LAYOUT.futureWest,b=L.east,dy=(eight.y-seven.y)*CELL_H;
  return eight.x*CELL_W+b[0]+1===seven.x*CELL_W+a[0]&&a[1]===b[1]+dy&&a[2]===b[2]+dy&&lane(seven,a,1)&&lane(eight,b,-1);
}
export function trackEightCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackEightPair(from,to))return false;
  const prior=from.id===PAMIR_TRACK07_ROOM;
  if(!trackEightLinked(prior?from:to,prior?to:from))return false;
  const [edge,t,b]=prior?PAMIR_TRACK07_LAYOUT.futureWest:L.east;
  return dir===(prior?'l':'r')&&(x===edge||x===edge+(prior?-1:1))&&y>=t&&y<=b;
}
export function trackEightGateFace(room:RoomDef,at:readonly[number,number],seven:Neighbor,eight:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK07_ROOM&&at[0]===PAMIR_TRACK07_LAYOUT.futureWest[0]&&at[1]===PAMIR_TRACK07_LAYOUT.futureWest[1])return trackEightLinked(room,eight);
  if(room.id===PAMIR_TRACK08_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return trackEightLinked(seven,room);
}
export function trackEightGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,seven:Neighbor,eight:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK08_GATE||!at)return;
  const face=trackEightGateFace(room,at,seven,eight);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackEightCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor,five:Neighbor,six:Neighbor,seven:Neighbor,eight:Neighbor):string{
  const prior=trackSevenCheckpoint(s,n,two,three,four,five,six,seven);
  if(prior!==PAMIR_TRACK07_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK08_ROOM)||!eight||!trackEightLinked(seven,eight))return prior;
  const [x,y]=L.start,starts=eight.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&eight.rows[y-1]?.[x]==='.'&&eight.rows[y]?.[x]==='.'&&
    eight.rows[y+1]?.[x]==='#'?PAMIR_TRACK08_ROOM:prior;
}
