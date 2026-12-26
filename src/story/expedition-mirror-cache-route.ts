import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_MIRROR_ROAD_ROOM,isAuthoredRimMirrorRoad} from '../world/mirror-road-route';
import {RIM_MIRROR_CACHE_ROOM,RIM_MIRROR_CACHE_GATE,RIM_MIRROR_CACHE_RECEIPT,RIM_MIRROR_CACHE_LAYOUT as L,isAuthoredRimMirrorCache} from '../world/mirror-cache-route';
import {mirrorRoadAllows} from './expedition-mirror-road-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
export const mirrorCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_MIRROR_CACHE_RECEIPT]===1;
export const mirrorCachePassKey=()=> 'pass:rim_mirror_cache|rim_mirror_road@x-17,-416.5';
export const mirrorCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_MIRROR_ROAD_ROOM)&&s.visited.includes(RIM_MIRROR_CACHE_ROOM)&&s.flags[mirrorCachePassKey()]===1;
export const mirrorCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_MIRROR_ROAD_ROOM&&b.id===RIM_MIRROR_CACHE_ROOM||b.id===RIM_MIRROR_ROAD_ROOM&&a.id===RIM_MIRROR_CACHE_ROOM;
export function mirrorCacheLinked(cache?:RoomDef,road?:RoomDef):boolean{
 if(!cache||!road||!isAuthoredRimMirrorCache(cache)||!cache.secret||!isAuthoredRimMirrorRoad(road))return false;
 const [x,t,b]=L.road,[a,u,v]=L.east;
 if(road.x*CELL_W+x!==cache.x*CELL_W+a+1||road.y*CELL_H+t!==cache.y*CELL_H+u||b-t!==v-u)return false;
 for(let y=t;y<=b;y++)if(road.rows[y]?.[x]!=='.'||road.rows[y]?.[x+1]!=='.'||cache.rows[u+y-t]?.[a]!=='.'||cache.rows[u+y-t]?.[a-1]!=='.')return false;
 if(road.rows[b+1]?.[x]!=='#'||cache.rows[v+1]?.[a]!=='#')return false;
 const g=(road.ents??[]).filter(e=>e.type==='gate'&&e.x===x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);
 return g.length===1&&g[0]?.y===t&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_MIRROR_CACHE_GATE&&!(cache.ents??[]).some(e=>e.type==='gate'&&e.x===a&&e.y<=v&&e.y+((e.h as number|undefined)??1)>u);
}
export function mirrorCacheTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===RIM_MIRROR_ROAD_ROOM;return mirrorCachePair(from,to)&&mirrorCacheLinked(out?to:from,out?from:to)&&(!out||mirrorRoadAllows(s));}
export function mirrorCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!mirrorCacheTraversal(from,to,s))return false;const out=from.id===RIM_MIRROR_ROAD_ROOM,[a,t,b]=out?L.road:L.east;return dir===(out?'l':'r')&&y>=t&&y<=b&&(x===a||x===a+(out?-1:1));}
export function mirrorCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_MIRROR_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return mirrorCacheLinked(cache,room);}
export function mirrorCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){if(!rooted||!mirrorCachePaid(s)||!mirrorCacheDiscovered(s)||!mirrorCacheLinked(cache,road))return false;const [x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';}
