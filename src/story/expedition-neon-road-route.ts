import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_NEON_ROAD_ROOM,RIM_NEON_ROAD_GATE,RIM_NEON_ROAD_RECEIPT,RIM_NEON_ROAD_LAYOUT as L,isAuthoredRimNeonRoad} from '../world/neon-rim-road-route';
export const NEON_CALL_ROOM='c_last_call';
type P=Pick<SaveData,'abilities'|'flags'>;
type Face=readonly[number,number,number];
export function neonRoadAllows(s:P){return Array.isArray(s.abilities)&&s.abilities.includes('double')&&s.flags.c_dispatch_done===1;}
export const neonRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_NEON_ROAD_RECEIPT]===1;
export const neonRoadPair=(a:RoomDef,b:RoomDef)=>a.id===NEON_CALL_ROOM&&b.id===RIM_NEON_ROAD_ROOM||b.id===NEON_CALL_ROOM&&a.id===RIM_NEON_ROAD_ROOM;
export function neonCallMounted(d?:RoomDef){
 if(!d||d.id!==NEON_CALL_ROOM||d.zone!=='city'||d.x!==12||d.y!==2||d.w!==2||d.h!==2||d.footprint?.join('/')!=='11/11')return false;
 const a=d.ents?.filter(e=>e.type==='lastCall'&&e.crank)??[];
 if(a.length!==1||a[0]?.x!==L.oldStart[0]||a[0]?.y!==L.oldStart[1])return false;
 for(const [l,r,f] of L.oldBrackets)for(let x=l;x<=r;x++)if(d.rows[f]?.[x]!=='='||d.rows[f-1]?.[x]!=='.')return false;
 const[l,r,f]=L.oldCollar;for(let x=l;x<=r;x++){if(d.rows[f]?.[x]!=='#')return false;for(let y=L.call[1];y<=L.call[2];y++)if(d.rows[y]?.[x]!=='.')return false;}
 return true;
}
function lane(d:RoomDef,[x,t,b]:Face,inward:1|-1){for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';}
function gates(d:RoomDef,[x,t,b]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=x&&e.x+((e.w as number|undefined)??1)>x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);}
export function neonRoadLinked(road?:RoomDef,call?:RoomDef){
 if(!road||!call||!isAuthoredRimNeonRoad(road)||!neonCallMounted(call))return false;
 const a=L.call,b=L.west,g=gates(call,a);
 return call.x*CELL_W+a[0]+1===road.x*CELL_W+b[0]&&call.y*CELL_H+a[1]===road.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&lane(call,a,-1)&&lane(road,b,1)&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[1]&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_NEON_ROAD_GATE&&gates(road,b).length===0;
}
export function neonRoadTraversal(from:RoomDef,to:RoomDef,s:P){const out=from.id===NEON_CALL_ROOM;return neonRoadPair(from,to)&&neonRoadLinked(out?to:from,out?from:to)&&(!out||neonRoadAllows(s));}
export function neonRoadCrossing(from:RoomDef,to:RoomDef,s:P,dir:string,x:number,y:number){if(!neonRoadTraversal(from,to,s))return false;const out=from.id===NEON_CALL_ROOM,[e,t,b]=out?L.call:L.west;return dir===(out?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(out?1:-1));}
export function neonRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===NEON_CALL_ROOM&&at[0]===L.call[0]&&at[1]===L.call[1])return neonRoadLinked(road,room);}
export function neonRoadGateProof(room:RoomDef,s:P,at:readonly[number,number]|undefined,road?:RoomDef,call?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_NEON_ROAD_ROOM)return neonRoadLinked(room,call);
 if(!at&&room.id===NEON_CALL_ROOM)return neonRoadLinked(road,room)&&neonRoadAllows(s);
 if(room.id!==NEON_CALL_ROOM||!at||at[0]!==L.call[0]||at[1]!==L.call[1])return;
 return neonRoadGateFace(room,at,road)===true&&(inbound||neonRoadAllows(s));
}
export function neonRoadArchive(s:Pick<SaveData,'abilities'|'flags'|'visited'>,road?:RoomDef,call?:RoomDef){
 if(!road||!Array.isArray(s.visited)||!s.visited.includes(NEON_CALL_ROOM)||!s.visited.includes(RIM_NEON_ROAD_ROOM)||!neonRoadAllows(s)||!neonRoadLinked(road,call))return false;
 const[x,y]=L.start,a=road.ents?.filter(e=>e.type==='start')??[];
 return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';
}

 /** Only a safe, genuinely supported old room address; no old quest or skill is granted. */
export function neonCallArchiveStand(s:Pick<SaveData,'flags'|'visited'>,call?:RoomDef,road?:RoomDef){
 if(!call||!s.visited.includes(NEON_CALL_ROOM)||!neonRoadLinked(road,call))return;
 const [x,y]=s.flags.c_dispatch_done===1?L.oldStart:[3,27] as const;
 if(call.rows[y-1]?.[x]!=='.'||call.rows[y]?.[x]!=='.'||call.rows[y+1]?.[x]!=='#')return;
 return {x:x+.5,floor:y+1};
}
