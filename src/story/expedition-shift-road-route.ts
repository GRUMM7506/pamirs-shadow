import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {FANN_ECHO_FLAG} from '../world/fann-echo';
import {FANN_TOOLS_ROOM,isAuthoredFannTools} from '../world/fann-tools';
import {RIM_SHIFT_ROAD_ROOM,RIM_SHIFT_ROAD_GATE,RIM_SHIFT_ROAD_RECEIPT,RIM_SHIFT_ROAD_LAYOUT as L,isAuthoredRimShiftRoad} from '../world/shift-rim-road-route';
type Progress=Pick<SaveData,'abilities'|'flags'>;
type Face=readonly[number,number,number];
export function shiftRoadAllows(s:Progress){const v:unknown=s.flags[FANN_ECHO_FLAG];return Array.isArray(s.abilities)&&s.abilities.includes('light')&&s.abilities.includes('double')&&typeof v==='number'&&Number.isFinite(v)&&v>0;}
export const shiftRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_SHIFT_ROAD_RECEIPT]===1;
export const shiftRoadPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_SHIFT_ROAD_ROOM&&b.id===FANN_TOOLS_ROOM||b.id===RIM_SHIFT_ROAD_ROOM&&a.id===FANN_TOOLS_ROOM;
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1){for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function shiftRoadLinked(road?:RoomDef,tools?:RoomDef){
 if(!road||!tools||!isAuthoredRimShiftRoad(road)||!isAuthoredFannTools(tools))return false;
 const a=L.roof,b=L.tools,g=gates(tools,b);
 return road.x*CELL_W+a[0]===tools.x*CELL_W+b[0]&&tools.y*CELL_H+b[2]+1===road.y*CELL_H+a[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,1)&&hatch(tools,b,-1)&&gates(road,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.y===b[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_SHIFT_ROAD_GATE;
}
export function shiftRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===FANN_TOOLS_ROOM;return shiftRoadPair(from,to)&&shiftRoadLinked(out?to:from,out?from:to)&&(!out||shiftRoadAllows(s));}
export function shiftRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!shiftRoadTraversal(from,to,s))return false;const out=from.id===FANN_TOOLS_ROOM,[l,r,e]=out?L.tools:L.roof;return dir===(out?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(out?1:-1));}
export function shiftRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===FANN_TOOLS_ROOM&&at[0]===L.tools[0]&&at[1]===L.tools[2])return shiftRoadLinked(road,room);}
export function shiftRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,tools?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_SHIFT_ROAD_ROOM)return shiftRoadLinked(room,tools);
 if(room.id!==FANN_TOOLS_ROOM||at&&(at[0]!==L.tools[0]||at[1]!==L.tools[2]))return;
 return shiftRoadGateFace(room,[L.tools[0],L.tools[2]],road)===true&&(inbound||shiftRoadAllows(s));
}
export function shiftRoadArchive(s:SaveData,road:RoomDef|undefined,tools:RoomDef|undefined,rooted:boolean){
 if(!rooted||!Array.isArray(s.visited)||!s.visited.includes(RIM_SHIFT_ROAD_ROOM)||!s.visited.includes(FANN_TOOLS_ROOM)||!shiftRoadAllows(s)||!shiftRoadLinked(road,tools))return false;
 const [x,y]=L.start,a=road?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road?.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';
}
