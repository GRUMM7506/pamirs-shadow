import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_CLOUD_ROAD_ROOM,isAuthoredRimCloudRoad} from '../world/cloud-rim-road-route';
import {RIM_CLOUD_CACHE_ROOM,RIM_CLOUD_CACHE_GATE,RIM_CLOUD_CACHE_RECEIPT,RIM_CLOUD_CACHE_NOTE,RIM_CLOUD_CACHE_LAYOUT as L,isAuthoredRimCloudCache} from '../world/cloud-rim-cache-route';
import {cloudRoadAllows} from './expedition-cloud-road-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
export const CLOUD_CACHE_COINS=45;
export const cloudCachePassKey=()=> 'pass:rim_cloud_cache|rim_cloud_road@x-25,-399.5';
export const cloudCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_CLOUD_CACHE_RECEIPT]===1;
export const cloudCacheHasNote=(s:Pick<SaveData,'flags'|'collected'>)=>cloudCachePaid(s)&&Array.isArray(s.collected)&&s.collected.includes(RIM_CLOUD_CACHE_NOTE);
export const cloudCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_CLOUD_ROAD_ROOM)&&s.visited.includes(RIM_CLOUD_CACHE_ROOM)&&s.flags[cloudCachePassKey()]===1;
export const cloudCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_CLOUD_ROAD_ROOM&&b.id===RIM_CLOUD_CACHE_ROOM||b.id===RIM_CLOUD_ROAD_ROOM&&a.id===RIM_CLOUD_CACHE_ROOM;
function lane(d:RoomDef,[x,t,b]:readonly[number,number,number],inward:1|-1){for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';}
function gates(d:RoomDef,[x,t,b]:readonly[number,number,number]){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=x&&e.x+((e.w as number|undefined)??1)>x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);}
export function cloudCacheLinked(cache?:RoomDef,road?:RoomDef){
 if(!cache||!road||!isAuthoredRimCloudCache(cache)||!cache.secret||!isAuthoredRimCloudRoad(road))return false;
 const a=L.road,b=L.east,g=gates(road,a);
 return road.x*CELL_W+a[0]===cache.x*CELL_W+b[0]+1&&road.y*CELL_H+a[1]===cache.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&lane(road,a,1)&&lane(cache,b,-1)&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[1]&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_CLOUD_CACHE_GATE&&gates(cache,b).length===0;
}
export const cloudCacheAllows=cloudRoadAllows;
export function cloudCacheTraversal(from:RoomDef,to:RoomDef,s:Progress,armed=false){const out=from.id===RIM_CLOUD_ROAD_ROOM;return cloudCachePair(from,to)&&cloudCacheLinked(out?to:from,out?from:to)&&(!out||cloudCacheAllows(s)&&armed);}
export function cloudCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,armed=false){if(!cloudCacheTraversal(from,to,s,armed))return false;const out=from.id===RIM_CLOUD_ROAD_ROOM,[a,t,b]=out?L.road:L.east;return dir===(out?'l':'r')&&y>=t&&y<=b&&(x===a||x===a+(out?-1:1));}
export function cloudCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_CLOUD_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return cloudCacheLinked(cache,room);}
export function cloudCacheGateProof(room:RoomDef,s:Progress&Pick<SaveData,'visited'>,at:readonly[number,number]|undefined,cache?:RoomDef,road?:RoomDef,inbound=false,armed=false):boolean|undefined{
 if(!at&&room.id===RIM_CLOUD_CACHE_ROOM)return cloudCacheLinked(room,road)&&cloudCacheDiscovered(s);
 if(room.id!==RIM_CLOUD_ROAD_ROOM||!at||at[0]!==L.road[0]||at[1]!==L.road[1])return;
 return cloudCacheLinked(cache,room)&&(inbound||cloudCacheAllows(s)&&armed);
}
export function cloudCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){
 if(!rooted||!cloudCacheHasNote(s)||!cloudCacheDiscovered(s)||!cloudCacheLinked(cache,road))return false;
 const[x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];
 return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';
}
