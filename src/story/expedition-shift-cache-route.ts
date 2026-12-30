import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_SHIFT_ROAD_ROOM,isAuthoredRimShiftRoad} from '../world/shift-rim-road-route';
import {RIM_SHIFT_CACHE_ROOM,RIM_SHIFT_CACHE_GATE,RIM_SHIFT_CACHE_RECEIPT,RIM_SHIFT_CACHE_LAYOUT as L,isAuthoredRimShiftCache} from '../world/shift-rim-cache-route';
import {shiftRoadAllows} from './expedition-shift-road-route';
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Face=readonly[number,number,number];
export const shiftCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_SHIFT_CACHE_RECEIPT]===1;
export const shiftCachePassKey=()=> 'pass:rim_shift_cache|rim_shift_road@y31,-705';
export const shiftCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_SHIFT_ROAD_ROOM)&&s.visited.includes(RIM_SHIFT_CACHE_ROOM)&&s.flags[shiftCachePassKey()]===1;
export const shiftCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_SHIFT_ROAD_ROOM&&b.id===RIM_SHIFT_CACHE_ROOM||b.id===RIM_SHIFT_ROAD_ROOM&&a.id===RIM_SHIFT_CACHE_ROOM;
function hatch(d:RoomDef,[l,r,y]:Face,inward:1|-1){for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!=='.'||d.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(d:RoomDef,[l,r,y]:Face){return (d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
export function shiftCacheLinked(cache?:RoomDef,road?:RoomDef){
 if(!cache||!road||!cache.secret||!isAuthoredRimShiftCache(cache)||!isAuthoredRimShiftRoad(road))return false;
 const a=L.roof,b=L.road,g=gates(road,b);
 if(road.x*CELL_W+b[0]!==cache.x*CELL_W+a[0]||road.y*CELL_H+b[2]+1!==cache.y*CELL_H+a[2]||a[1]-a[0]!==b[1]-b[0]||!hatch(cache,a,1)||!hatch(road,b,-1))return false;
 for(const [l,r,f] of [L.roadDrop,L.beam])for(let x=l;x<=r;x++)if(road.rows[f]?.[x]!=='=')return false;
 for(const x of [73,74,75])if(road.rows[13]?.[x]!=='#')return false;
 for(let x=L.roadShoulder[0];x<=L.roadShoulder[1];x++)if(road.rows[L.roadShoulder[2]]?.[x]!=='#')return false;
 return gates(cache,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.y===b[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_SHIFT_CACHE_GATE;
}
export function shiftCacheTraversal(from:RoomDef,to:RoomDef,s:Progress,armed=false){const out=from.id===RIM_SHIFT_ROAD_ROOM;return shiftCachePair(from,to)&&shiftCacheLinked(out?to:from,out?from:to)&&(!out||shiftRoadAllows(s)&&armed);}
export function shiftCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,armed=false){if(!shiftCacheTraversal(from,to,s,armed))return false;const out=from.id===RIM_SHIFT_ROAD_ROOM,[l,r,e]=out?L.road:L.roof;return dir===(out?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(out?1:-1));}
export function shiftCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_SHIFT_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return shiftCacheLinked(cache,room);}
export function shiftCacheGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,cache?:RoomDef,road?:RoomDef,inbound=false,armed=false):boolean|undefined{
 if(!at&&room.id===RIM_SHIFT_CACHE_ROOM)return shiftCacheLinked(room,road);
 if(room.id!==RIM_SHIFT_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[2]))return;
 return shiftCacheGateFace(room,[L.road[0],L.road[2]],cache)===true&&(inbound||shiftRoadAllows(s)&&armed);
}
export function shiftCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){
 if(!rooted||!shiftCachePaid(s)||!shiftCacheDiscovered(s)||!shiftCacheLinked(cache,road))return false;
 const [x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';
}
