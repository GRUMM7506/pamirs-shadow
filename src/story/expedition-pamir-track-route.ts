import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {WATCH_REAR_ROOM,WATCH_REAR_LAYOUT,WATCH_REAR_GATE,isAuthoredWatchRear,watchRearCheckpoint} from '../world/expedition-watch-rear';
import {SNOW_BOWL_ROOM,SNOW_BOWL_LAYOUT,snowBowlCheckpoint,isAuthoredSnowBowl} from '../world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_LAYOUT,OBSERVATORY_BACK_GATE,isAuthoredObservatoryBeacon,observatoryBackReady} from '../world/observatory-beacon-route';
import {OBSERVATORY} from '../world/observatory';
import {pamirLeopardWon} from '../world/expedition-pamir-peak';
import {PAMIR_TRACK_ROOM,PAMIR_TRACK_GATE,PAMIR_TRACK_LAYOUT as L,isAuthoredPamirTrack} from '../world/pamir-track-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Progress&Pick<SaveData,'visited'>;
const positive=(v:unknown)=>v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
export function trackLeopardWon(s:Progress):boolean{
  return Array.isArray(s.bosses)&&pamirLeopardWon(s)&&(positive(s.flags['boss:leopard'])||s.bosses.includes('leopard'));
}
export function trackAllows(s:Progress):boolean{
  return Array.isArray(s.abilities)&&s.abilities.includes('hook')&&trackLeopardWon(s);
}
function lane(r:RoomDef,[x,t,b]:Face,inward:1|-1,flag:string):boolean{
  for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  if(r.rows[b+1]?.[x]!=='#'||r.rows[b+1]?.[x+inward]!=='#')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===flag;
}
function linked(west:RoomDef,east:RoomDef,w:Face,e:Face,flag:string):boolean{
  const dy=(east.y-west.y)*CELL_H;
  return west.x*CELL_W+w[0]+1===east.x*CELL_W+e[0]&&w[1]===e[1]+dy&&w[2]===e[2]+dy&&
    lane(west,w,-1,flag)&&lane(east,e,1,flag);
}
function rearAuthored(r:RoomDef):boolean{return isAuthoredWatchRear(r)&&r.x===24&&r.y===-16;}
export function trackPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===PAMIR_TRACK_ROOM&&b.id===WATCH_REAR_ROOM||b.id===PAMIR_TRACK_ROOM&&a.id===WATCH_REAR_ROOM;
}
export function trackLinked(rear:Neighbor,track:Neighbor):boolean{
  return !!rear&&!!track&&rearAuthored(rear)&&isAuthoredPamirTrack(track)&&linked(rear,track,L.rear,L.west,PAMIR_TRACK_GATE);
}
export function trackCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!trackPair(from,to))return false;
  const leaving=from.id===PAMIR_TRACK_ROOM;
  if(!trackLinked(leaving?to:from,leaving?from:to))return false;
  const [edge,t,b]=leaving?L.west:L.rear;
  return dir===(leaving?'l':'r')&&(x===edge||x===edge+(leaving?-1:1))&&y>=t&&y<=b;
}
export function trackGateFace(room:RoomDef,at:readonly[number,number],rear:Neighbor,track:Neighbor):boolean|undefined{
  if(room.id===WATCH_REAR_ROOM&&at[0]===L.rear[0]&&at[1]===L.rear[1])return trackLinked(room,track);
  if(room.id===PAMIR_TRACK_ROOM&&at[0]===L.west[0]&&at[1]===L.west[1])return trackLinked(rear,room);
}
export function trackGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,rear:Neighbor,track:Neighbor):boolean|undefined{
  if(flag!==PAMIR_TRACK_GATE||!at)return;
  const face=trackGateFace(room,at,rear,track);
  return face===undefined?undefined:trackAllows(s)&&face;
}
export type TrackNeighbors={rear:Neighbor;track:Neighbor;bowl:Neighbor;beacon:Neighbor};
/** Keep the known old checkpoint semantics, but require an actually authored
 * earlier physical root and a visited rear address before accepting this NEW room. */
export function trackCheckpoint(s:Archive,n:TrackNeighbors):string{
  const {rear,track,bowl,beacon}=n;
  const prior=watchRearCheckpoint(s);
  if(prior!==WATCH_REAR_ROOM)return prior;
  if(!trackAllows(s)||!track||!rear||!trackLinked(rear,track)||
    !s.visited.includes(WATCH_REAR_ROOM)||!s.visited.includes(PAMIR_TRACK_ROOM))return WATCH_REAR_ROOM;
  const fromBowl=!!bowl&&isAuthoredSnowBowl(bowl)&&bowl.x===18&&bowl.y===-22&&snowBowlCheckpoint(s)===SNOW_BOWL_ROOM&&
    linked(bowl,rear,SNOW_BOWL_LAYOUT.back,WATCH_REAR_LAYOUT.bowl,WATCH_REAR_GATE);
  const fromBeacon=!!beacon&&isAuthoredObservatoryBeacon(beacon)&&observatoryBackReady(s)&&positive(s.flags[OBSERVATORY.shutter])&&
    linked(beacon,rear,OBSERVATORY_BEACON_LAYOUT.watch,WATCH_REAR_LAYOUT.futureBeacon,OBSERVATORY_BACK_GATE);
  if(!fromBowl&&!fromBeacon)return WATCH_REAR_ROOM;
  const [x,y]=L.start,starts=track.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&track.rows[y-1]?.[x]==='.'&&track.rows[y]?.[x]==='.'&&
    track.rows[y+1]?.[x]==='#'?PAMIR_TRACK_ROOM:WATCH_REAR_ROOM;
}
