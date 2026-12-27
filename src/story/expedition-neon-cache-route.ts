import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_NEON_ROAD_ROOM,isAuthoredRimNeonRoad} from '../world/neon-rim-road-route';
import {RIM_NEON_CACHE_ROOM,RIM_NEON_CACHE_GATE,RIM_NEON_CACHE_RECEIPT,RIM_NEON_CACHE_PLATE,RIM_NEON_CACHE_LAYOUT as L,isAuthoredRimNeonCache} from '../world/neon-rim-cache-route';
import {neonRoadAllows,neonRoadArchive,neonCallArchiveStand} from './expedition-neon-road-route';
import {neonCacheReflectionMounted,neonCachePlateMounted} from '../gfx/expedition-city-neon-cache';
type P=Pick<SaveData,'abilities'|'flags'>;
type Face=readonly[number,number,number];
type Spot=readonly[number,number];
export const neonCachePassKey=()=> 'pass:rim_neon_cache|rim_neon_road@x15,42.5';
export const NEON_CACHE_COINS=40;
export const neonCacheAllows=neonRoadAllows;
export const neonCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_NEON_CACHE_RECEIPT]===1;
export const neonCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_NEON_ROAD_ROOM)&&s.visited.includes(RIM_NEON_CACHE_ROOM)&&s.flags[neonCachePassKey()]===1;
export const neonCacheHasPlate=(s:Pick<SaveData,'flags'|'visited'|'collected'>)=>neonCachePaid(s)&&neonCacheDiscovered(s)&&Array.isArray(s.collected)&&s.collected.includes(RIM_NEON_CACHE_PLATE);
export const neonCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_NEON_ROAD_ROOM&&b.id===RIM_NEON_CACHE_ROOM||b.id===RIM_NEON_ROAD_ROOM&&a.id===RIM_NEON_CACHE_ROOM;
function lane(d:RoomDef,[x,t,b]:Face,inward:1|-1){for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';}
function gates(d:RoomDef,[x,t,b]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=x&&e.x+((e.w as number|undefined)??1)>x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);}
function mounted(d:RoomDef,type:string,[x,y]:Spot){const m=(d.ents??[]).filter(e=>e.type===type);return m.length===1&&m[0]?.x===x&&m[0]?.y===y;}
function hard(d:RoomDef,[x,y]:Spot){return d.rows[y-1]?.[x]==='.'&&d.rows[y]?.[x]==='.'&&d.rows[y+1]?.[x]==='#';}
export function neonCacheLinked(cache?:RoomDef,road?:RoomDef){
 if(!cache||!road||!isAuthoredRimNeonCache(cache)||cache.secret!==true||!isAuthoredRimNeonRoad(road))return false;
 const a=L.road,b=L.west,g=gates(road,a),[l,r,f]=L.high;
 if(road.x*CELL_W+a[0]+1!==cache.x*CELL_W+b[0]||road.y*CELL_H+a[1]!==cache.y*CELL_H+b[1]||a[2]-a[1]!==b[2]-b[1]||!lane(road,a,-1)||!lane(cache,b,1)||gates(cache,b).length!==0||g.length!==1||g[0]?.x!==a[0]||g[0]?.y!==a[1]||g[0]?.w!==1||g[0]?.h!==5||g[0]?.flag!==RIM_NEON_CACHE_GATE)return false;
 if(!mounted(road,'rimNeonCacheSeam',L.control)||!mounted(cache,'rimNeonCacheClaim',L.claim)||!mounted(cache,'start',L.start)||!hard(cache,L.start)||!hard(cache,L.claim)||!neonCacheReflectionMounted(road)||!neonCachePlateMounted(cache))return false;
 for(let x=l;x<=r;x++)if(road.rows[f]?.[x]!=='='||road.rows[f-1]?.[x]!=='.'||road.rows[f-2]?.[x]!=='.')return false;
 const [u,v,bottom]=L.stance;for(let x=u;x<=v;x++)if(road.rows[bottom]?.[x]!=='#'||road.rows[bottom-1]?.[x]!=='.'||road.rows[bottom-2]?.[x]!=='.')return false;
 return true;
}
export function neonCacheTraversal(from:RoomDef,to:RoomDef,s:P,armed=false){const out=from.id===RIM_NEON_ROAD_ROOM;return neonCachePair(from,to)&&neonCacheLinked(out?to:from,out?from:to)&&(!out||neonCacheAllows(s)&&armed);}
export function neonCacheCrossing(from:RoomDef,to:RoomDef,s:P,dir:string,x:number,y:number,armed=false){if(!neonCacheTraversal(from,to,s,armed))return false;const out=from.id===RIM_NEON_ROAD_ROOM,[e,t,b]=out?L.road:L.west;return dir===(out?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(out?1:-1));}
export function neonCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_NEON_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return neonCacheLinked(cache,room);}
export function neonCacheGateProof(room:RoomDef,s:P&Pick<SaveData,'visited'>,at:readonly[number,number]|undefined,cache?:RoomDef,road?:RoomDef,inbound=false,armed=false){
 if(!at&&room.id===RIM_NEON_CACHE_ROOM)return neonCacheLinked(room,road)&&neonCacheDiscovered(s);
 if(room.id!==RIM_NEON_ROAD_ROOM||!at||at[0]!==L.road[0]||at[1]!==L.road[1])return false;
 return neonCacheLinked(cache,room)&&(inbound||neonCacheAllows(s)&&armed);
}
export function neonCacheRootCheckpoint(s:SaveData,lookup:(id:string)=>RoomDef|undefined){
 const road=lookup(RIM_NEON_ROAD_ROOM),call=lookup('c_last_call'),cache=lookup(RIM_NEON_CACHE_ROOM);
 const rooted=neonRoadArchive(s,road,call);
 return rooted&&neonCacheLinked(cache,road)&&neonCacheHasPlate(s)?RIM_NEON_CACHE_ROOM:rooted?RIM_NEON_ROAD_ROOM:neonCallArchiveStand(s,call,road)?'c_last_call':'c_roof';
}
