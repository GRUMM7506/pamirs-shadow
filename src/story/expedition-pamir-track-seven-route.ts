import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK06_ROOM,PAMIR_TRACK06_LAYOUT,isAuthoredPamirTrack06} from '../world/pamir-track06-route';
import {PAMIR_TRACK07_ROOM,PAMIR_TRACK07_GATE,PAMIR_TRACK07_LAYOUT as L,isAuthoredPamirTrack07} from '../world/pamir-track07-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackSixCheckpoint} from './expedition-pamir-track-six-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackSixCheckpoint>[0];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===PAMIR_TRACK07_GATE;
}
export function trackSevenPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK06_ROOM&&b.id===PAMIR_TRACK07_ROOM||a.id===PAMIR_TRACK07_ROOM&&b.id===PAMIR_TRACK06_ROOM;
}
export function trackSevenLinked(six:Neighbor,seven:Neighbor):boolean{
  if(!six||!seven||!isAuthoredPamirTrack06(six)||!isAuthoredPamirTrack07(seven))return false;
  const a=PAMIR_TRACK06_LAYOUT.future,b=L.roof;
  return six.x*CELL_W+a[0]===seven.x*CELL_W+b[0]&&six.y*CELL_H+a[2]+1===seven.y*CELL_H+b[2]&&
    a[1]-a[0]===b[1]-b[0]&&hatch(six,a,-1)&&hatch(seven,b,1);
}
export function trackSevenCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackSevenPair(from,to))return false;
  const prior=from.id===PAMIR_TRACK06_ROOM;
  if(!trackSevenLinked(prior?from:to,prior?to:from))return false;
  const [l,r,edge]=prior?PAMIR_TRACK06_LAYOUT.future:L.roof;
  return dir===(prior?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(prior?1:-1));
}
export function trackSevenGateFace(room:RoomDef,at:readonly[number,number],six:Neighbor,seven:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK06_ROOM&&at[0]===PAMIR_TRACK06_LAYOUT.future[0]&&at[1]===PAMIR_TRACK06_LAYOUT.future[2])return trackSevenLinked(room,seven);
  if(room.id===PAMIR_TRACK07_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return trackSevenLinked(six,room);
}
export function trackSevenGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,six:Neighbor,seven:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK07_GATE||!at)return;
  const face=trackSevenGateFace(room,at,six,seven);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackSevenCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor,five:Neighbor,six:Neighbor,seven:Neighbor):string{
  const prior=trackSixCheckpoint(s,n,two,three,four,five,six);
  if(prior!==PAMIR_TRACK06_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK07_ROOM)||!seven||!trackSevenLinked(six,seven))return prior;
  const [x,y]=L.start,starts=seven.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&seven.rows[y-1]?.[x]==='.'&&seven.rows[y]?.[x]==='.'&&
    seven.rows[y+1]?.[x]==='#'?PAMIR_TRACK07_ROOM:prior;
}
