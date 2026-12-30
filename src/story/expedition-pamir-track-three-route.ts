import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK02_ROOM,PAMIR_TRACK02_LAYOUT,isAuthoredPamirTrack02} from '../world/pamir-track02-route';
import {PAMIR_TRACK03_ROOM,PAMIR_TRACK03_GATE,PAMIR_TRACK03_LAYOUT as L,isAuthoredPamirTrack03} from '../world/pamir-track03-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackTwoCheckpoint} from './expedition-pamir-track-two-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackTwoCheckpoint>[0];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===PAMIR_TRACK03_GATE;
}
export function trackThreePair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK02_ROOM&&b.id===PAMIR_TRACK03_ROOM||a.id===PAMIR_TRACK03_ROOM&&b.id===PAMIR_TRACK02_ROOM;
}
export function trackThreeLinked(two:Neighbor,three:Neighbor):boolean{
  if(!two||!three||!isAuthoredPamirTrack02(two)||!isAuthoredPamirTrack03(three))return false;
  const a=PAMIR_TRACK02_LAYOUT.track03,b=L.bottom;
  return two.x*CELL_W+a[0]===three.x*CELL_W+b[0]&&three.y*CELL_H+b[2]+1===two.y*CELL_H+a[2]&&
    a[1]-a[0]===b[1]-b[0]&&hatch(two,a,1)&&hatch(three,b,-1,'=');
}
export function trackThreeCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackThreePair(from,to))return false;
  const leaving=from.id===PAMIR_TRACK03_ROOM;
  if(!trackThreeLinked(leaving?to:from,leaving?from:to))return false;
  const [l,r,edge]=leaving?L.bottom:PAMIR_TRACK02_LAYOUT.track03;
  return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
}
export function trackThreeGateFace(room:RoomDef,at:readonly[number,number],two:Neighbor,three:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK02_ROOM&&at[0]===PAMIR_TRACK02_LAYOUT.track03[0]&&at[1]===PAMIR_TRACK02_LAYOUT.track03[2])return trackThreeLinked(room,three);
  if(room.id===PAMIR_TRACK03_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return trackThreeLinked(two,room);
}
export function trackThreeGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,two:Neighbor,three:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK03_GATE||!at)return;
  const face=trackThreeGateFace(room,at,two,three);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackThreeCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor):string{
  const prior=trackTwoCheckpoint(s,n,two);
  if(prior!==PAMIR_TRACK02_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK03_ROOM)||!three||!trackThreeLinked(two,three))return prior;
  const [x,y]=L.start,starts=three.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&three.rows[y-1]?.[x]==='.'&&three.rows[y]?.[x]==='.'&&
    three.rows[y+1]?.[x]==='#'?PAMIR_TRACK03_ROOM:prior;
}
