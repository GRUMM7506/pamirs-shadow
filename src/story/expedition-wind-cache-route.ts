import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_WIND_ROAD_ROOM,isAuthoredRimWindRoad} from '../world/wind-rim-road-route';
import {RIM_WIND_CACHE_ROOM,RIM_WIND_CACHE_GATE,RIM_WIND_CACHE_RECEIPT,RIM_WIND_CACHE_LAYOUT as L,isAuthoredRimWindCache} from '../world/wind-rim-cache-route';
import {windRoadAllows} from './expedition-wind-road-route';
import {windEndRootCheckpoint} from './expedition-wind-end-route';
type Progress=Pick<SaveData,'flags'|'abilities'|'bosses'>;
type Face=readonly[number,number,number];
export const WIND_CACHE_PATCH_KEY='find:rim_wind_cache:guide_patch';
export const windCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_WIND_CACHE_RECEIPT]===1;
export const windCacheHasPatch=(s:Pick<SaveData,'flags'|'collected'>)=>windCachePaid(s)&&Array.isArray(s.collected)&&s.collected.includes(WIND_CACHE_PATCH_KEY);
export const windCachePassKey=()=> 'pass:rim_wind_cache|rim_wind_road@y-5,1155';
export const windCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_WIND_ROAD_ROOM)&&s.visited.includes(RIM_WIND_CACHE_ROOM)&&s.flags[windCachePassKey()]===1;
export const windCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_WIND_ROAD_ROOM&&b.id===RIM_WIND_CACHE_ROOM||b.id===RIM_WIND_ROAD_ROOM&&a.id===RIM_WIND_CACHE_ROOM;
function hatch(d:RoomDef,[l,r,y]:Face,inward:1|-1){for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!=='.'||d.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(d:RoomDef,[l,r,y]:Face){return (d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
export function windCacheLinked(cache?:RoomDef,road?:RoomDef){
 if(!cache||!road||!cache.secret||!isAuthoredRimWindCache(cache)||!isAuthoredRimWindRoad(road))return false;
 const a=L.road,b=L.bottom,g=gates(road,a);
 if(road.x*CELL_W+a[0]!==cache.x*CELL_W+b[0]||road.y*CELL_H+a[2]!==cache.y*CELL_H+b[2]+1||a[1]-a[0]!==b[1]-b[0]||!hatch(road,a,1)||!hatch(cache,b,-1))return false;
 const [rx,ry]=L.ring,[mx,my]=L.ringRoof,anchors=road.ents?.filter(e=>e.type==='anchor')??[];
 if(rx!==mx||road.rows[my]?.[mx]!=='#'||anchors.length!==3||anchors.filter(e=>e.x===rx&&e.y===ry).length!==1)return false;
 for(let y=my+1;y<=ry;y++)if(road.rows[y]?.[rx]!=='.')return false;
 for(const [l,r,f] of [L.shelf,L.roadTread])for(let x=l;x<=r;x++)if(road.rows[f]?.[x]!=='=')return false;
 return gates(cache,b).length===0&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_WIND_CACHE_GATE;
}
export function windCacheTraversal(from:RoomDef,to:RoomDef,s:Progress,armed=false){const out=from.id===RIM_WIND_ROAD_ROOM;return windCachePair(from,to)&&windCacheLinked(out?to:from,out?from:to)&&(!out||windRoadAllows(s)&&armed);}
export function windCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,armed=false){if(!windCacheTraversal(from,to,s,armed))return false;const out=from.id===RIM_WIND_ROAD_ROOM,[l,r,e]=out?L.road:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function windCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_WIND_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return windCacheLinked(cache,room);}
export function windCacheGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,cache?:RoomDef,road?:RoomDef,inbound=false,armed=false):boolean|undefined{
 if(!at&&room.id===RIM_WIND_CACHE_ROOM)return windCacheLinked(room,road);
 if(room.id!==RIM_WIND_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[2]))return;
 return windCacheGateFace(room,[L.road[0],L.road[2]],cache)===true&&(inbound||windRoadAllows(s)&&armed);
}
export function windCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){
 if(!rooted||!windCacheHasPatch(s)||!windCacheDiscovered(s)||!windCacheLinked(cache,road))return false;
 const [x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';
}
export function windCacheRootCheckpoint(s:SaveData,lookup:(id:string)=>RoomDef|undefined){
 const old=windEndRootCheckpoint(s,lookup),rooted=old===RIM_WIND_ROAD_ROOM||old==='rim_wind_end';
 return windCacheArchive(s,lookup(RIM_WIND_CACHE_ROOM),lookup(RIM_WIND_ROAD_ROOM),rooted)?RIM_WIND_CACHE_ROOM:rooted?RIM_WIND_ROAD_ROOM:old;
}
