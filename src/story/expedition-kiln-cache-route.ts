import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_KILN_ROAD_ROOM,isAuthoredRimKilnRoad} from '../world/kiln-rim-road-route';
import {RIM_KILN_CACHE_ROOM,RIM_KILN_CACHE_GATE,RIM_KILN_CACHE_RECEIPT,RIM_KILN_CACHE_LAYOUT as L,isAuthoredRimKilnCache} from '../world/kiln-rim-cache-route';
import {kilnRoadAllows} from './expedition-kiln-road-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
export const kilnCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_KILN_CACHE_RECEIPT]===1;
export const kilnCachePassKey=()=> 'pass:rim_kiln_cache|rim_kiln_road@x-36,-195.5';
export const kilnCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_KILN_ROAD_ROOM)&&s.visited.includes(RIM_KILN_CACHE_ROOM)&&s.flags[kilnCachePassKey()]===1;
export const kilnCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_KILN_ROAD_ROOM&&b.id===RIM_KILN_CACHE_ROOM||b.id===RIM_KILN_ROAD_ROOM&&a.id===RIM_KILN_CACHE_ROOM;
export function kilnCacheLinked(cache?:RoomDef,road?:RoomDef):boolean{
 if(!cache||!road||!isAuthoredRimKilnCache(cache)||!cache.secret||!isAuthoredRimKilnRoad(road))return false;
 const [x,t,b]=L.road,[a,u,v]=L.east;
 if(road.x*CELL_W+x!==cache.x*CELL_W+a+1||road.y*CELL_H+t!==cache.y*CELL_H+u||b-t!==v-u)return false;
 for(let y=t;y<=b;y++)if(road.rows[y]?.[x]!=='.'||road.rows[y]?.[x+1]!=='.'||cache.rows[u+y-t]?.[a]!=='.'||cache.rows[u+y-t]?.[a-1]!=='.')return false;
 if(road.rows[b+1]?.[x]!=='#'||cache.rows[v+1]?.[a]!=='#')return false;
 const g=(road.ents??[]).filter(e=>e.type==='gate'&&e.x===x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);
 return g.length===1&&g[0]?.y===t&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_KILN_CACHE_GATE&&!(cache.ents??[]).some(e=>e.type==='gate'&&e.x===a&&e.y<=v&&e.y+((e.h as number|undefined)??1)>u);
}
export function kilnCacheTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===RIM_KILN_ROAD_ROOM;return kilnCachePair(from,to)&&kilnCacheLinked(out?to:from,out?from:to)&&(!out||kilnRoadAllows(s));}
export function kilnCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!kilnCacheTraversal(from,to,s))return false;const out=from.id===RIM_KILN_ROAD_ROOM,[a,t,b]=out?L.road:L.east;return dir===(out?'l':'r')&&y>=t&&y<=b&&(x===a||x===a+(out?-1:1));}
export function kilnCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_KILN_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return kilnCacheLinked(cache,room);}
export function kilnCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){if(!rooted||!kilnCachePaid(s)||!kilnCacheDiscovered(s)||!kilnCacheLinked(cache,road))return false;const [x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';}
