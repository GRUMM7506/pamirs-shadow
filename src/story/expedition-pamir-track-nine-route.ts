import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK08_ROOM,PAMIR_TRACK08_LAYOUT,isAuthoredPamirTrack08} from '../world/pamir-track08-route';
import {PAMIR_TRACK09_ROOM,PAMIR_TRACK09_GATE,PAMIR_TRACK09_LAYOUT as L,isAuthoredPamirTrack09} from '../world/pamir-track09-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackEightCheckpoint} from './expedition-pamir-track-eight-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackEightCheckpoint>[0];
function lane(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  if(r.rows[b+1]?.[x]!=='#'||r.rows[b+1]?.[x+inward]!=='#')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===PAMIR_TRACK09_GATE;
}
export function trackNinePair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK08_ROOM&&b.id===PAMIR_TRACK09_ROOM||a.id===PAMIR_TRACK09_ROOM&&b.id===PAMIR_TRACK08_ROOM;
}
export function trackNineLinked(eight:Neighbor,nine:Neighbor):boolean{
  if(!eight||!nine||!isAuthoredPamirTrack08(eight)||!isAuthoredPamirTrack09(nine))return false;
  const a=PAMIR_TRACK08_LAYOUT.future,b=L.east,dy=(nine.y-eight.y)*CELL_H;
  return nine.x*CELL_W+b[0]+1===eight.x*CELL_W+a[0]&&a[1]===b[1]+dy&&a[2]===b[2]+dy&&lane(eight,a,1)&&lane(nine,b,-1);
}
export function trackNineCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackNinePair(from,to))return false;
  const prior=from.id===PAMIR_TRACK08_ROOM;
  if(!trackNineLinked(prior?from:to,prior?to:from))return false;
  const [edge,t,b]=prior?PAMIR_TRACK08_LAYOUT.future:L.east;
  return dir===(prior?'l':'r')&&(x===edge||x===edge+(prior?-1:1))&&y>=t&&y<=b;
}
export function trackNineGateFace(room:RoomDef,at:readonly[number,number],eight:Neighbor,nine:Neighbor):boolean|undefined{
  if(room.id===PAMIR_TRACK08_ROOM&&at[0]===PAMIR_TRACK08_LAYOUT.future[0]&&at[1]===PAMIR_TRACK08_LAYOUT.future[1])return trackNineLinked(room,nine);
  if(room.id===PAMIR_TRACK09_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return trackNineLinked(eight,room);
}
export function trackNineGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,eight:Neighbor,nine:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK09_GATE||!at)return;
  const face=trackNineGateFace(room,at,eight,nine);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export function trackNineCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor,five:Neighbor,six:Neighbor,seven:Neighbor,eight:Neighbor,nine:Neighbor):string{
  const prior=trackEightCheckpoint(s,n,two,three,four,five,six,seven,eight);
  if(prior!==PAMIR_TRACK08_ROOM||!trackAllows(s)||!s.visited.includes(PAMIR_TRACK09_ROOM)||!nine||!trackNineLinked(eight,nine))return prior;
  const [x,y]=L.start,starts=nine.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&nine.rows[y-1]?.[x]==='.'&&nine.rows[y]?.[x]==='.'&&
    nine.rows[y+1]?.[x]==='#'?PAMIR_TRACK09_ROOM:prior;
}
