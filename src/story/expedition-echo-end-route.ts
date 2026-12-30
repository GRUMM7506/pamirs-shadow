import {TILE} from '../config';
import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_ECHO_ROAD_ROOM,isAuthoredRimEchoRoad} from '../world/echo-rim-road-route';
import {RIM_ECHO_END_ROOM,RIM_ECHO_END_GATE,RIM_ECHO_END_LAYOUT as L,RIM_ECHO_END_RECEIPT,isAuthoredRimEchoEnd} from '../world/echo-rim-end-route';
import {echoRoadEarned} from './expedition-echo-road-route';
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'>;
type Drop={cx:number;cy:number;bottom:number;dropT:number;body:{vy:number}};
export const ECHO_PATTERN_KEY='find:rim_echo_end:pattern';
export const echoEndPaid=(s:Progress)=>s.flags[RIM_ECHO_END_RECEIPT]===1;
export const echoEndHasPattern=(s:Pick<SaveData,'flags'|'collected'>)=>echoEndPaid(s)&&Array.isArray(s.collected)&&s.collected.includes(ECHO_PATTERN_KEY);
export const echoEndPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_ECHO_ROAD_ROOM&&b.id===RIM_ECHO_END_ROOM||b.id===RIM_ECHO_ROAD_ROOM&&a.id===RIM_ECHO_END_ROOM;
function hatch(d:RoomDef,[l,r,y]:Face,inward:1|-1,lip='.') {for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!==lip||d.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(d:RoomDef,[l,r,y]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
export function echoEndLinked(end?:RoomDef,road?:RoomDef){
 if(!end||!road||!isAuthoredRimEchoEnd(end)||!isAuthoredRimEchoRoad(road))return false;
 const a=L.road,b=L.top,g=gates(road,a);
 return road.x*CELL_W+a[0]===end.x*CELL_W+b[0]&&road.y*CELL_H+a[2]+1===end.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,-1,'=')&&hatch(end,b,1)&&gates(end,b).length===0&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_ECHO_END_GATE;
}
export function echoEndTraversal(from:RoomDef,to:RoomDef,s:Progress,previewApproach=false){const out=from.id===RIM_ECHO_ROAD_ROOM;return echoEndPair(from,to)&&echoEndLinked(out?to:from,out?from:to)&&(!out||echoRoadEarned(s)||previewApproach);}
export function echoEndCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number,previewApproach=false){if(!echoEndTraversal(from,to,s,previewApproach))return false;const out=from.id===RIM_ECHO_ROAD_ROOM,[l,r,e]=out?L.road:L.top;return dir===(out?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(out?1:-1));}
/** A genuine drop transfers once the player's centre enters the bottom lip.
 * The outer tilemap clamps the one-way lip; holding Jump can slow the fall so
 * dropT expires at the edge. Centre entry keeps all receipt and aperture
 * requirements and never treats ordinary walking on the lip as a descent. */
export function echoEndDropCrossing(road:RoomDef,end:RoomDef,s:Progress,q:Drop,ph:number,previewApproach=false){return road.id===RIM_ECHO_ROAD_ROOM&&end.id===RIM_ECHO_END_ROOM&&q.dropT>0&&q.body.vy>0&&q.cy>=ph-TILE&&q.bottom>ph-TILE&&echoEndCrossing(road,end,s,'d',Math.floor(q.cx/TILE),Math.floor(q.cy/TILE),previewApproach);}
export function echoEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{if(room.id===RIM_ECHO_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return echoEndLinked(end,room);}
export function echoEndGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false,previewApproach=false):boolean|undefined{
 if(!at&&room.id===RIM_ECHO_END_ROOM)return echoEndLinked(room,road);
 if(room.id!==RIM_ECHO_ROAD_ROOM||!at||at[0]!==L.road[0]||at[1]!==L.road[2])return;
 return echoEndGateFace(room,at,end)===true&&(inbound||echoRoadEarned(s)||previewApproach);
}
export function echoEndArchive(s:Pick<SaveData,'flags'|'visited'>,end?:RoomDef,road?:RoomDef,rooted=false){
 if(!rooted||!end||!echoRoadEarned(s)||!Array.isArray(s.visited)||!s.visited.includes(RIM_ECHO_ROAD_ROOM)||!s.visited.includes(RIM_ECHO_END_ROOM)||!echoEndLinked(end,road))return false;
 const[x,y]=L.start,a=end.ents?.filter(e=>e.type==='start')??[];
 return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&end.rows[y-1]?.[x]==='.'&&end.rows[y]?.[x]==='.'&&end.rows[y+1]?.[x]==='#';
}
