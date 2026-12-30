import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef,type EntDef} from '../world/room';
import {RIM_RIVER_ROAD_ROOM,RIM_RIVER_ROAD_LAYOUT as P,isAuthoredRimRiverRoad} from '../world/river-rim-road-route';
import {RIM_RIVER_CACHE_ROOM,RIM_RIVER_CACHE_GATE,RIM_RIVER_CACHE_RECEIPT,RIM_RIVER_CACHE_BIRD,RIM_RIVER_CACHE_LAYOUT as L,isAuthoredRimRiverCache} from '../world/river-rim-cache-route';
import {riverRoadAllows} from './expedition-river-road-route';
import {riverEndRootCheckpoint} from './expedition-river-end-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
type Box=readonly[number,number,number,number];
export const riverCachePassKey=()=> 'pass:rim_river_cache|rim_river_road@x3,246.5';
export const RIVER_CACHE_COINS=30;
export const riverCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_RIVER_CACHE_RECEIPT]===1;
export const riverCacheHasBird=(s:Pick<SaveData,'flags'|'collected'>)=>riverCachePaid(s)&&Array.isArray(s.collected)&&s.collected.includes(RIM_RIVER_CACHE_BIRD);
export const riverCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_RIVER_ROAD_ROOM)&&s.visited.includes(RIM_RIVER_CACHE_ROOM)&&s.flags[riverCachePassKey()]===1;
export const riverCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_RIVER_ROAD_ROOM&&b.id===RIM_RIVER_CACHE_ROOM||b.id===RIM_RIVER_ROAD_ROOM&&a.id===RIM_RIVER_CACHE_ROOM;
export function riverCurrentMatches(e:EntDef,[x,y,w,h]:Box,flow:number){return e.type==='current'&&e.x===x&&e.y===y&&e.w===w&&e.h===h&&e.flow===flow&&(e.period===undefined||e.period===0)&&e.readable===true;}
function box(d:RoomDef,[l,t,r,b]:Box,ch:string){for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!==ch)return false;return true;}
export function riverCacheLinked(cache?:RoomDef,road?:RoomDef){
 if(!cache||!road||!isAuthoredRimRiverCache(cache)||!cache.secret||!isAuthoredRimRiverRoad(road))return false;
 const [x,t,b]=L.road,[a,u,v]=L.east;
 if(road.x*CELL_W+x!==cache.x*CELL_W+a+1||road.y*CELL_H+t!==cache.y*CELL_H+u||b-t!==v-u)return false;
 if(!box(road,[x,t,x+1,b],'.')||!box(cache,[a-1,u,a,v],'.')||road.rows[b+1]?.[x]!=='#'||cache.rows[v+1]?.[a]!=='#')return false;
 const gates=(d:RoomDef,col:number,top:number,bottom:number)=>(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=col&&e.x+((e.w as number|undefined)??1)>col&&e.y<=bottom&&e.y+((e.h as number|undefined)??1)>top);
 const g=gates(road,x,t,b);if(g.length!==1||g[0]?.x!==x||g[0]?.y!==t||g[0]?.w!==1||g[0]?.h!==5||g[0]?.flag!==RIM_RIVER_CACHE_GATE||gates(cache,a,u,v).length)return false;
 if(!box(road,L.root,'#')||!box(road,[1,13,3,19],'~')||!box(road,[6,13,7,19],'~')||!box(road,[1,17,7,19],'~')||!box(road,[1,6,3,10],'.')||!box(road,[1,11,3,11],'='))return false;
 const currents=road.ents?.filter(e=>e.type==='current')??[];
 return currents.length===2&&currents.filter(e=>riverCurrentMatches(e,P.current,P.flow)).length===1&&currents.filter(e=>riverCurrentMatches(e,L.current,L.flow)).length===1;
}
export const riverCacheAllows=riverRoadAllows;
export function riverCacheTraversal(from:RoomDef,to:RoomDef,s:Progress,armed=false){const out=from.id===RIM_RIVER_ROAD_ROOM;return riverCachePair(from,to)&&riverCacheLinked(out?to:from,out?from:to)&&(!out||riverCacheAllows(s)&&armed);}
export function riverCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,armed=false){if(!riverCacheTraversal(from,to,s,armed))return false;const out=from.id===RIM_RIVER_ROAD_ROOM,[a,t,b]=out?L.road:L.east;return dir===(out?'l':'r')&&y>=t&&y<=b&&(x===a||x===a+(out?-1:1));}
export function riverCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_RIVER_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return riverCacheLinked(cache,room);}
export function riverCacheGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,cache?:RoomDef,road?:RoomDef,inbound=false,armed=false):boolean|undefined{
 if(!at&&room.id===RIM_RIVER_CACHE_ROOM)return riverCacheLinked(room,road);
 // The same flag is also used by the older Moor roof. Never swallow that gate or its no-face checks.
 if(room.id!==RIM_RIVER_ROAD_ROOM||!at||at[0]!==L.road[0]||at[1]!==L.road[1])return;
 return riverCacheLinked(cache,room)&&(inbound||riverCacheAllows(s)&&armed);
}
export function riverCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){if(!rooted||!riverCacheHasBird(s)||!riverCacheDiscovered(s)||!riverCacheLinked(cache,road))return false;const[x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';}
export function riverCacheRootCheckpoint(s:SaveData,lookup:(id:string)=>RoomDef|undefined){const old=riverEndRootCheckpoint(s,lookup),rooted=old===RIM_RIVER_ROAD_ROOM||old==='rim_river_end';return riverCacheArchive(s,lookup(RIM_RIVER_CACHE_ROOM),lookup(RIM_RIVER_ROAD_ROOM),rooted)?RIM_RIVER_CACHE_ROOM:old;}
