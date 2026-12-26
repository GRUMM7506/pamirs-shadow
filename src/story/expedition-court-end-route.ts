import type {SaveData} from '../game/save';
import {COPPER_GLINT_ID} from '../game/amulets';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_COURT_ROAD_ROOM,isAuthoredRimCourtRoad} from '../world/court-rim-road-route';
import {RIM_COURT_END_ROOM,RIM_COURT_END_GATE,RIM_COURT_END_RECEIPT,RIM_COURT_END_LAYOUT as L,isAuthoredRimCourtEnd} from '../world/court-rim-end-route';
import {courtRoadEarned,courtRoadRootCheckpoint} from './expedition-court-road-route';
type Face=readonly[number,number,number];
export const courtEndPaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_COURT_END_RECEIPT]===1;
export const courtEndHasCharm=(s:Pick<SaveData,'flags'|'amulets'>)=>courtEndPaid(s)&&Array.isArray(s.amulets)&&s.amulets.includes(COPPER_GLINT_ID);
export const courtEndPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_COURT_ROAD_ROOM&&b.id===RIM_COURT_END_ROOM||b.id===RIM_COURT_ROAD_ROOM&&a.id===RIM_COURT_END_ROOM;
function hatch(d:RoomDef,[l,r,y]:Face,inward:1|-1){for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!=='.'||d.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(d:RoomDef,[l,r,y]:Face){return (d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
export function courtEndLinked(end?:RoomDef,road?:RoomDef){
 if(!end||!road||!isAuthoredRimCourtEnd(end)||!isAuthoredRimCourtRoad(road))return false;
 const a=L.road,b=L.bottom,g=gates(road,a);
 return road.x*CELL_W+a[0]===end.x*CELL_W+b[0]&&road.y*CELL_H+a[2]===end.y*CELL_H+b[2]+1&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,1)&&hatch(end,b,-1)&&gates(end,b).length===0&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_COURT_END_GATE;
}
export function courtEndTraversal(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>){const out=from.id===RIM_COURT_ROAD_ROOM;return courtEndPair(from,to)&&courtEndLinked(out?to:from,out?from:to)&&(!out||courtRoadEarned(s));}
export function courtEndCrossing(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,dir:string,x:number,y:number){if(!courtEndTraversal(from,to,s))return false;const out=from.id===RIM_COURT_ROAD_ROOM,[l,r,e]=out?L.road:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function courtEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{if(room.id===RIM_COURT_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return courtEndLinked(end,room);}
export function courtEndGateProof(room:RoomDef,s:Pick<SaveData,'flags'>,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_COURT_END_ROOM)return courtEndLinked(room,road);
 if(room.id!==RIM_COURT_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[2]))return;
 return courtEndGateFace(room,[L.road[0],L.road[2]],end)===true&&(inbound||courtRoadEarned(s));
}
export function courtEndArchive(s:SaveData,end:RoomDef|undefined,road:RoomDef|undefined,rooted:boolean){
 if(!rooted||!courtRoadEarned(s)||!Array.isArray(s.visited)||!s.visited.includes(RIM_COURT_ROAD_ROOM)||!s.visited.includes(RIM_COURT_END_ROOM)||!courtEndLinked(end,road))return false;
 const [x,y]=L.start,a=end?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&end?.rows[y-1]?.[x]==='.'&&end.rows[y]?.[x]==='.'&&end.rows[y+1]?.[x]==='#';
}
export function courtEndRootCheckpoint(s:SaveData,lookup:(id:string)=>RoomDef|undefined){const root=courtRoadRootCheckpoint(s,lookup);return courtEndArchive(s,lookup(RIM_COURT_END_ROOM),lookup(RIM_COURT_ROAD_ROOM),root===RIM_COURT_ROAD_ROOM)?RIM_COURT_END_ROOM:root;}
