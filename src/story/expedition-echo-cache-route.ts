import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_ECHO_ROAD_ROOM,isAuthoredRimEchoRoad} from '../world/echo-rim-road-route';
import {RIM_ECHO_CACHE_ROOM,RIM_ECHO_CACHE_GATE,RIM_ECHO_CACHE_INNER_GATE,RIM_ECHO_CACHE_RECEIPT,RIM_ECHO_CACHE_FRAME,RIM_ECHO_CACHE_LAYOUT as L,isAuthoredRimEchoCache} from '../world/echo-rim-cache-route';
import {echoRoadAllows} from './expedition-echo-road-route';
type Progress=Pick<SaveData,'abilities'|'flags'>;
export const ECHO_CACHE_COINS=50;
export const echoCachePassKey=()=> 'pass:rim_echo_cache|rim_echo_road@x-5,467.5';
export const echoCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_ECHO_CACHE_RECEIPT]===1;
export const echoCacheHasFrame=(s:Pick<SaveData,'flags'|'collected'>)=>echoCachePaid(s)&&Array.isArray(s.collected)&&s.collected.includes(RIM_ECHO_CACHE_FRAME);
export const echoCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_ECHO_ROAD_ROOM)&&s.visited.includes(RIM_ECHO_CACHE_ROOM)&&s.flags[echoCachePassKey()]===1;
export const echoCacheHasAlbum=(s:Pick<SaveData,'flags'|'collected'|'visited'>)=>echoCacheHasFrame(s)&&echoCacheDiscovered(s);
export const echoCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_ECHO_ROAD_ROOM&&b.id===RIM_ECHO_CACHE_ROOM||a.id===RIM_ECHO_CACHE_ROOM&&b.id===RIM_ECHO_ROAD_ROOM;
type Face=readonly[number,number,number];
function lane(d:RoomDef,[x,t,b]:Face,inward:1|-1){for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';}
function gates(d:RoomDef,[x,t,b]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=x&&e.x+((e.w as number|undefined)??1)>x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);}
function exactGate(d:RoomDef,a:Face,flag:string){const g=gates(d,a);return g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[1]&&g[0]?.w===1&&g[0]?.h===a[2]-a[1]+1&&g[0]?.flag===flag;}
export function echoCacheLinked(cache?:RoomDef,road?:RoomDef){
 if(!cache||!road||!isAuthoredRimEchoCache(cache)||!cache.secret||!isAuthoredRimEchoRoad(road))return false;
 const a=L.road,b=L.west;
 return road.x*CELL_W+a[0]+1===cache.x*CELL_W+b[0]&&road.y*CELL_H+a[1]===cache.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&lane(road,a,-1)&&lane(cache,b,1)&&exactGate(road,a,RIM_ECHO_CACHE_GATE)&&gates(cache,b).length===0&&exactGate(cache,L.gate,RIM_ECHO_CACHE_INNER_GATE);
}
export const echoCacheAllows=echoRoadAllows;
export function echoCacheTraversal(from:RoomDef,to:RoomDef,s:Progress,armed=false){const out=from.id===RIM_ECHO_ROAD_ROOM;return echoCachePair(from,to)&&echoCacheLinked(out?to:from,out?from:to)&&(!out||echoCacheAllows(s)&&armed);}
export function echoCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,armed=false){if(!echoCacheTraversal(from,to,s,armed))return false;const out=from.id===RIM_ECHO_ROAD_ROOM,[a,t,b]=out?L.road:L.west;return dir===(out?'r':'l')&&y>=t&&y<=b&&(x===a||x===a+(out?1:-1));}
export function echoCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef,road?:RoomDef):boolean|undefined{
 if(room.id===RIM_ECHO_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return echoCacheLinked(cache,room);
 if(room.id===RIM_ECHO_CACHE_ROOM&&at[0]===L.gate[0]&&at[1]===L.gate[1])return echoCacheLinked(room,road);
}
export function echoCacheGateProof(room:RoomDef,s:Progress&Pick<SaveData,'visited'|'collected'>,flag:string,at:readonly[number,number]|undefined,cache?:RoomDef,road?:RoomDef,inbound=false,armed=false,innerOpen=false):boolean|undefined{
 if(flag===RIM_ECHO_CACHE_GATE){
  if(!at&&room.id===RIM_ECHO_CACHE_ROOM)return echoCacheLinked(room,road)&&echoCacheDiscovered(s);
  if(room.id!==RIM_ECHO_ROAD_ROOM||!at||at[0]!==L.road[0]||at[1]!==L.road[1])return false;
  return echoCacheLinked(cache,room)&&(inbound||echoCacheAllows(s)&&armed);
 }
 if(flag!==RIM_ECHO_CACHE_INNER_GATE)return;
 if(room.id!==RIM_ECHO_CACHE_ROOM||!at||at[0]!==L.gate[0]||at[1]!==L.gate[1])return false;
 return echoCacheLinked(room,road)&&(innerOpen||echoCacheDiscovered(s)&&echoCacheHasFrame(s));
}
export function echoCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){
 if(!rooted||!echoCacheHasFrame(s)||!echoCacheDiscovered(s)||!echoCacheLinked(cache,road))return false;
 const[x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];
 return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';
}
