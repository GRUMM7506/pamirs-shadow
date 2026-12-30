import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK05_ROOM,PAMIR_TRACK05_LAYOUT,isAuthoredPamirTrack05} from '../world/pamir-track05-route';
import {PAMIR_TRACK06_ROOM,PAMIR_TRACK06_GATE,PAMIR_TRACK06_LAYOUT as L,isAuthoredPamirTrack06} from '../world/pamir-track06-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackFiveCheckpoint} from './expedition-pamir-track-five-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackFiveCheckpoint>[0];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===PAMIR_TRACK06_GATE;
}
export function trackSixPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK05_ROOM&&b.id===PAMIR_TRACK06_ROOM||a.id===PAMIR_TRACK06_ROOM&&b.id===PAMIR_TRACK05_ROOM;
}
export function trackSixLinked(five:Neighbor,six:Neighbor):boolean{
  if(!five||!six||!isAuthoredPamirTrack05(five)||!isAuthoredPamirTrack06(six))return false;
  const a=PAMIR_TRACK05_LAYOUT.future,b=L.roof;
  return five.x*CELL_W+a[0]===six.x*CELL_W+b[0]&&five.y*CELL_H+a[2]+1===six.y*CELL_H+b[2]&&
    a[1]-a[0]===b[1]-b[0]&&hatch(five,a,-1)&&hatch(six,b,1);
}
export function trackSixCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackSixPair(from,to))return false;
  const prior=from.id===PAMIR_TRACK05_ROOM;
  if(!trackSixLinked(prior?from:to,prior?to:from))return false;
  const [l,r,edge]=prior?PAMIR_TRACK05_LAYOUT.future:L.roof;
  return dir===(prior?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(prior?1:-1));
}
export function trackSixGateFace(room:RoomDef,at:readonly[number,number],five:Neighbor,six:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK05_ROOM&&at[0]===PAMIR_TRACK05_LAYOUT.future[0]&&at[1]===PAMIR_TRACK05_LAYOUT.future[2])return trackSixLinked(room,six);
  if(room.id===PAMIR_TRACK06_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return trackSixLinked(five,room);
}
export function trackSixGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,five:Neighbor,six:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK06_GATE||!at)return;
  const face=trackSixGateFace(room,at,five,six);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackSixCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor,five:Neighbor,six:Neighbor):string{
  const prior=trackFiveCheckpoint(s,n,two,three,four,five);
  if(prior!==PAMIR_TRACK05_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK06_ROOM)||!six||!trackSixLinked(five,six))return prior;
  const [x,y]=L.start,starts=six.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&six.rows[y-1]?.[x]==='.'&&six.rows[y]?.[x]==='.'&&
    six.rows[y+1]?.[x]==='#'?PAMIR_TRACK06_ROOM:prior;
}
