import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK_ROOM,PAMIR_TRACK_LAYOUT,isAuthoredPamirTrack} from '../world/pamir-track-route';
import {PAMIR_TRACK02_ROOM,PAMIR_TRACK02_GATE,PAMIR_TRACK02_LAYOUT as L,isAuthoredPamirTrack02} from '../world/pamir-track02-route';
import {trackAllows,trackCheckpoint,type TrackNeighbors} from './expedition-pamir-track-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
type Archive=Parameters<typeof trackCheckpoint>[0];
function lane(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  if(r.rows[b+1]?.[x]!=='#'||r.rows[b+1]?.[x+inward]!=='#')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===PAMIR_TRACK02_GATE;
}
export function trackTwoPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK_ROOM&&b.id===PAMIR_TRACK02_ROOM||a.id===PAMIR_TRACK02_ROOM&&b.id===PAMIR_TRACK_ROOM;
}
export function trackTwoLinked(one:Neighbor,two:Neighbor):boolean{
  if(!one||!two||!isAuthoredPamirTrack(one)||!isAuthoredPamirTrack02(two))return false;
  const w=PAMIR_TRACK_LAYOUT.track02,e=L.west,dy=(two.y-one.y)*CELL_H;
  return one.x*CELL_W+w[0]+1===two.x*CELL_W+e[0]&&w[1]===e[1]+dy&&w[2]===e[2]+dy&&lane(one,w,-1)&&lane(two,e,1);
}
export function trackTwoCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackTwoPair(from,to))return false;
  const leaving=from.id===PAMIR_TRACK02_ROOM;
  if(!trackTwoLinked(leaving?to:from,leaving?from:to))return false;
  const [edge,t,b]=leaving?L.west:PAMIR_TRACK_LAYOUT.track02;
  return dir===(leaving?'l':'r')&&(x===edge||x===edge+(leaving?-1:1))&&y>=t&&y<=b;
}
export function trackTwoGateFace(room:RoomDef,at:readonly[number,number],one:Neighbor,two:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK_ROOM&&at[0]===PAMIR_TRACK_LAYOUT.track02[0]&&at[1]===PAMIR_TRACK_LAYOUT.track02[1])return trackTwoLinked(room,two);
  if(room.id===PAMIR_TRACK02_ROOM&&at[0]===L.west[0]&&at[1]===L.west[1])return trackTwoLinked(one,room);
}
export function trackTwoGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,one:Neighbor,two:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK02_GATE||!at)return;
  const face=trackTwoGateFace(room,at,one,two);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackTwoCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor):string{
  const prior=trackCheckpoint(s,n);
  if(prior!==PAMIR_TRACK_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK02_ROOM)||!two||!trackTwoLinked(n.track,two))return prior;
  const [x,y]=L.start,starts=two.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&two.rows[y-1]?.[x]==='.'&&two.rows[y]?.[x]==='.'&&
    two.rows[y+1]?.[x]==='#'?PAMIR_TRACK02_ROOM:prior;
}
