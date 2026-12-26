import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_SHIFT_ROAD_ROOM,isAuthoredRimShiftRoad} from '../world/shift-rim-road-route';
import {RIM_SHIFT_END_ROOM,RIM_SHIFT_END_GATE,RIM_SHIFT_END_RECEIPT,RIM_SHIFT_END_LAYOUT as L,isAuthoredRimShiftEnd} from '../world/shift-rim-end-route';
import {shiftRoadEarned} from './expedition-shift-road-route';
type Face=readonly[number,number,number];
export const SHIFT_LANTERN_KEY='find:rim_shift_end:shift_lantern';
export const shiftEndPaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_SHIFT_END_RECEIPT]===1;
export const shiftEndHasLantern=(s:Pick<SaveData,'flags'|'collected'>)=>shiftEndPaid(s)&&Array.isArray(s.collected)&&s.collected.includes(SHIFT_LANTERN_KEY);
export const shiftEndPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_SHIFT_END_ROOM&&b.id===RIM_SHIFT_ROAD_ROOM||b.id===RIM_SHIFT_END_ROOM&&a.id===RIM_SHIFT_ROAD_ROOM;
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1){for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function shiftEndLinked(end?:RoomDef,road?:RoomDef){
 if(!end||!road||!isAuthoredRimShiftEnd(end)||!isAuthoredRimShiftRoad(road))return false;
 const a=L.roof,b=L.road,g=gates(road,b),[l,r,f]=L.roadTread;
 if(road.x*CELL_W+b[0]!==end.x*CELL_W+a[0]||road.y*CELL_H+b[2]+1!==end.y*CELL_H+a[2]||a[1]-a[0]!==b[1]-b[0]||!hatch(end,a,1)||!hatch(road,b,-1))return false;
 for(let x=l;x<=r;x++)if(road.rows[f]?.[x]!=='=')return false;
 return gates(end,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.y===b[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_SHIFT_END_GATE;
}
export function shiftEndTraversal(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>){const out=from.id===RIM_SHIFT_ROAD_ROOM;return shiftEndPair(from,to)&&shiftEndLinked(out?to:from,out?from:to)&&(!out||shiftRoadEarned(s));}
export function shiftEndCrossing(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,dir:string,x:number,y:number){if(!shiftEndTraversal(from,to,s))return false;const out=from.id===RIM_SHIFT_ROAD_ROOM,[l,r,e]=out?L.road:L.roof;return dir===(out?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(out?1:-1));}
export function shiftEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{if(room.id===RIM_SHIFT_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return shiftEndLinked(end,room);}
export function shiftEndGateProof(room:RoomDef,s:Pick<SaveData,'flags'>,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_SHIFT_END_ROOM)return shiftEndLinked(room,road);
 if(room.id!==RIM_SHIFT_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[2]))return;
 return shiftEndGateFace(room,[L.road[0],L.road[2]],end)===true&&(inbound||shiftRoadEarned(s));
}
export function shiftEndArchive(s:SaveData,end:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){
 if(!rooted||!Array.isArray(s.visited)||!s.visited.includes(RIM_SHIFT_ROAD_ROOM)||!s.visited.includes(RIM_SHIFT_END_ROOM)||!shiftRoadEarned(s)||!shiftEndLinked(end,road))return false;
 const [x,y]=L.start,a=end?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&end?.rows[y-1]?.[x]==='.'&&end.rows[y]?.[x]==='.'&&end.rows[y+1]?.[x]==='#';
}
