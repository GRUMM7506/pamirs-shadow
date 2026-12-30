import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_COURT_ROAD_ROOM,RIM_COURT_ROAD_LAYOUT as P,isAuthoredRimCourtRoad} from '../world/court-rim-road-route';
import {RIM_COURT_CACHE_ROOM,RIM_COURT_CACHE_GATE,RIM_COURT_CACHE_LAYOUT as L,isAuthoredRimCourtCache} from '../world/court-rim-cache-route';
import {courtRoadAllows} from './expedition-court-road-route';
import {courtEndRootCheckpoint} from './expedition-court-end-route';
import {courtCacheHasSlip} from './expedition-court-cache-reward';
type Progress=Pick<SaveData,'abilities'|'flags'>;
export const courtCachePassKey=()=> 'pass:rim_court_cache|rim_court_road@x-7,25.5';
export const courtCacheDiscovered=(s:Pick<SaveData,'flags'|'visited'>)=>Array.isArray(s.visited)&&s.visited.includes(RIM_COURT_ROAD_ROOM)&&s.visited.includes(RIM_COURT_CACHE_ROOM)&&s.flags[courtCachePassKey()]===1;
export const courtCachePair=(a:RoomDef,b:RoomDef)=>a.id===RIM_COURT_ROAD_ROOM&&b.id===RIM_COURT_CACHE_ROOM||b.id===RIM_COURT_ROAD_ROOM&&a.id===RIM_COURT_CACHE_ROOM;
export function courtCacheLinked(cache?:RoomDef,road?:RoomDef):boolean{
 if(!cache||!road||!isAuthoredRimCourtCache(cache)||!cache.secret||!isAuthoredRimCourtRoad(road))return false;
 const [x,t,b]=L.road,[a,u,v]=L.east;
 if(road.x*CELL_W+x!==cache.x*CELL_W+a+1||road.y*CELL_H+t!==cache.y*CELL_H+u||b-t!==v-u)return false;
 for(let y:number=t;y<=b;y++)if(road.rows[y]?.[x]!=='.'||road.rows[y]?.[x+1]!==((y===L.shelf[2]&&x+1===L.shelf[0])?'=':'.')||cache.rows[u+y-t]?.[a]!=='.'||cache.rows[u+y-t]?.[a-1]!=='.')return false;
 if(road.rows[b+1]?.[x]!=='#'||cache.rows[v+1]?.[a]!=='#')return false;
 const g=(road.ents??[]).filter(e=>e.type==='gate'&&e.x===x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);
 const [rx,ry]=L.ring,[hx,hy]=L.ringRoof,anchors=road.ents?.filter(e=>e.type==='anchor')??[];
 if(rx!==hx||road.rows[hy]?.[hx]!=='#'||anchors.length!==3||![P.first,P.second,L.ring].every(([x,y])=>anchors.filter(e=>e.x===x&&e.y===y).length===1))return false;
 for(let y=hy+1;y<=ry;y++)if(road.rows[y]?.[rx]!=='.')return false;
 for(let x=L.shelf[0];x<=L.shelf[1];x++)if(road.rows[L.shelf[2]]?.[x]!=='=')return false;
 if(road.rows[L.rivet[1]]?.[L.rivet[0]]!=='.'||road.rows[L.rivetBack[1]]?.[L.rivetBack[0]]!=='#')return false;
 return g.length===1&&g[0]?.y===t&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_COURT_CACHE_GATE&&!(cache.ents??[]).some(e=>e.type==='gate'&&e.x===a&&e.y<=v&&e.y+((e.h as number|undefined)??1)>u);
}
export const courtCacheAllows=(s:Progress)=>courtRoadAllows(s)&&s.abilities.includes('light');
export function courtCacheTraversal(from:RoomDef,to:RoomDef,s:Progress,launch=false){const out=from.id===RIM_COURT_ROAD_ROOM;return courtCachePair(from,to)&&courtCacheLinked(out?to:from,out?from:to)&&(!out||courtCacheAllows(s)&&launch);}
export function courtCacheCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,launch=false){if(!courtCacheTraversal(from,to,s,launch))return false;const out=from.id===RIM_COURT_ROAD_ROOM,[a,t,b]=out?L.road:L.east;return dir===(out?'l':'r')&&y>=t&&y<=b&&(x===a||x===a+(out?-1:1));}
export function courtCacheGateFace(room:RoomDef,at:readonly[number,number],cache?:RoomDef):boolean|undefined{if(room.id===RIM_COURT_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return courtCacheLinked(cache,room);}
export function courtCacheArchive(s:SaveData,cache:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){if(!rooted||!courtCacheHasSlip(s)||!courtCacheDiscovered(s)||!courtCacheLinked(cache,road))return false;const [x,y]=L.start,a=cache?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&cache?.rows[y-1]?.[x]==='.'&&cache.rows[y]?.[x]==='.'&&cache.rows[y+1]?.[x]==='#';}

export function courtCacheGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,cache?:RoomDef,road?:RoomDef,inbound=false,armed=false):boolean|undefined{
 if(!at&&room.id===RIM_COURT_CACHE_ROOM)return courtCacheLinked(room,road);
 if(room.id!==RIM_COURT_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[1]))return;
 return courtCacheGateFace(room,[L.road[0],L.road[1]],cache)===true&&(inbound||courtCacheAllows(s)&&armed);
}
export function courtCacheRootCheckpoint(s:SaveData,lookup:(id:string)=>RoomDef|undefined){
 const old=courtEndRootCheckpoint(s,lookup),rooted=old===RIM_COURT_ROAD_ROOM||old==='rim_court_end';
 return courtCacheArchive(s,lookup(RIM_COURT_CACHE_ROOM),lookup(RIM_COURT_ROAD_ROOM),rooted)?RIM_COURT_CACHE_ROOM:rooted?RIM_COURT_ROAD_ROOM:old;
}
