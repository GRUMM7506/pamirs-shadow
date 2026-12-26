import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_RIDGE_ROOM,isAuthoredRimRidge} from '../world/ridge-route';
import {RIM_RIDGE_CACHE_ROOM,RIM_RIDGE_CACHE_GATE,RIM_RIDGE_CACHE_RECEIPT,RIM_RIDGE_CACHE_LAYOUT as L,isAuthoredRimRidgeCache} from '../world/ridge-cache-route';
import {ridgeAllows} from './expedition-ridge-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
export const ridgeCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_RIDGE_CACHE_RECEIPT]===1;
export const ridgeCachePassKey=()=> 'pass:rim_ridge_cache|rim_ridge_road@x6,-416.5';
export const ridgeCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_RIDGE_ROOM)&&s.visited.includes(RIM_RIDGE_CACHE_ROOM)&&s.flags[ridgeCachePassKey()]===1;
export const ridgeCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_RIDGE_ROOM&&b.id===RIM_RIDGE_CACHE_ROOM||b.id===RIM_RIDGE_ROOM&&a.id===RIM_RIDGE_CACHE_ROOM;
export function ridgeCacheLinked(cache?:RoomDef,road?:RoomDef):boolean{
 if(!cache||!road||!isAuthoredRimRidgeCache(cache)||!cache.secret||!isAuthoredRimRidge(road))return false;
 const [x,t,b]=L.road,[a,u,v]=L.east;
 if(road.x*CELL_W+x!==cache.x*CELL_W+a+1||road.y*CELL_H+t!==cache.y*CELL_H+u||b-t!==v-u)return false;
 for(let y=t;y<=b;y++)if(road.rows[y]?.[x]!=='.'||road.rows[y]?.[x+1]!=='.'||cache.rows[u+y-t]?.[a]!=='.'||cache.rows[u+y-t]?.[a-1]!=='.')return false;
 if(road.rows[b+1]?.[x]!=='#'||cache.rows[v+1]?.[a]!=='#')return false;
 const g=(road.ents??[]).filter(e=>e.type==='gate'&&e.x===x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);
 return g.length===1&&g[0]?.y===t&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_RIDGE_CACHE_GATE&&!(cache.ents??[]).some(e=>e.type==='gate'&&e.x===a&&e.y<=v&&e.y+((e.h as number|undefined)??1)>u);
}
export function ridgeCacheTraversal(from:RoomDef,to:RoomDef,s:Progress,launch=false){const out=from.id===RIM_RIDGE_ROOM;return ridgeCachePair(from,to)&&ridgeCacheLinked(out?to:from,out?from:to)&&(!out||ridgeAllows(s)&&launch);}
export function ridgeCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,launch=false){if(!ridgeCacheTraversal(from,to,s,launch))return false;const out=from.id===RIM_RIDGE_ROOM,[a,t,b]=out?L.road:L.east;return dir===(out?'l':'r')&&y>=t&&y<=b&&(x===a||x===a+(out?-1:1));}
export function ridgeCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_RIDGE_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return ridgeCacheLinked(cache,room);}
export function ridgeCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){if(!rooted||!ridgeCachePaid(s)||!ridgeCacheDiscovered(s)||!ridgeCacheLinked(cache,road))return false;const [x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';}
