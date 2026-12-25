import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK09_ROOM,PAMIR_TRACK09_LAYOUT,isAuthoredPamirTrack09} from '../world/pamir-track09-route';
import {PAMIR_TRACK10_ROOM,PAMIR_TRACK10_GATE,PAMIR_TRACK10_LAYOUT as L,isAuthoredPamirTrack10} from '../world/pamir-track10-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackNineCheckpoint} from './expedition-pamir-track-nine-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackNineCheckpoint>[0];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===PAMIR_TRACK10_GATE;
}
export function trackTenPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK09_ROOM&&b.id===PAMIR_TRACK10_ROOM||a.id===PAMIR_TRACK10_ROOM&&b.id===PAMIR_TRACK09_ROOM;
}
export function trackTenLinked(nine:Neighbor,ten:Neighbor):boolean{
  if(!nine||!ten||!isAuthoredPamirTrack09(nine)||!isAuthoredPamirTrack10(ten))return false;
  const a=PAMIR_TRACK09_LAYOUT.future,b=L.bottom;
  return nine.x*CELL_W+a[0]===ten.x*CELL_W+b[0]&&nine.y*CELL_H+a[2]===ten.y*CELL_H+b[2]+1&&
    a[1]-a[0]===b[1]-b[0]&&hatch(nine,a,1)&&hatch(ten,b,-1,'=');
}
export function trackTenCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackTenPair(from,to))return false;
  const prior=from.id===PAMIR_TRACK09_ROOM;
  if(!trackTenLinked(prior?from:to,prior?to:from))return false;
  const [l,r,edge]=prior?PAMIR_TRACK09_LAYOUT.future:L.bottom;
  return dir===(prior?'u':'d')&&x>=l&&x<=r&&(y===edge||y===edge+(prior?-1:1));
}
export function trackTenGateFace(room:RoomDef,at:readonly[number,number],nine:Neighbor,ten:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK09_ROOM&&at[0]===PAMIR_TRACK09_LAYOUT.future[0]&&at[1]===PAMIR_TRACK09_LAYOUT.future[2])return trackTenLinked(room,ten);
  if(room.id===PAMIR_TRACK10_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return trackTenLinked(nine,room);
}
export function trackTenGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,nine:Neighbor,ten:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK10_GATE||!at)return;
  const face=trackTenGateFace(room,at,nine,ten);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackTenCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor,five:Neighbor,six:Neighbor,seven:Neighbor,eight:Neighbor,nine:Neighbor,ten:Neighbor):string{
  const prior=trackNineCheckpoint(s,n,two,three,four,five,six,seven,eight,nine);
  if(prior!==PAMIR_TRACK09_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK10_ROOM)||!ten||!trackTenLinked(nine,ten))return prior;
  const [x,y]=L.start,starts=ten.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&ten.rows[y-1]?.[x]==='.'&&ten.rows[y]?.[x]==='.'&&
    ten.rows[y+1]?.[x]==='#'?PAMIR_TRACK10_ROOM:prior;
}
export const TRACK_SNOW_KEY='design:snow';
export function trackSnowReleased(s:Pick<SaveData,'flags'>):boolean{return s.flags[TRACK_SNOW_KEY]===1;}
