import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {TUGAI_MOOR_ROOM,isAuthoredTugaiMoor} from '../world/moor-route';
import {RIM_RIVER_ROAD_ROOM,RIM_RIVER_ROAD_GATE,RIM_RIVER_ROAD_RECEIPT,RIM_RIVER_ROAD_LAYOUT as L,isAuthoredRimRiverRoad} from '../world/river-rim-road-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
export function riverRoadAllows(s:Progress){const v:unknown=s.flags['boss:boar'];return Array.isArray(s.abilities)&&s.abilities.includes('swim')&&Array.isArray(s.bosses)&&(v===true||typeof v==='number'&&Number.isFinite(v)&&v>0||s.bosses.includes('boar'));}
export const riverRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_RIVER_ROAD_RECEIPT]===1;
export const riverRoadPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_RIVER_ROAD_ROOM&&b.id===TUGAI_MOOR_ROOM||b.id===RIM_RIVER_ROAD_ROOM&&a.id===TUGAI_MOOR_ROOM;
type Face=readonly[number,number,number];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip:string){for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y===y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function riverRoadLinked(road?:RoomDef,moor?:RoomDef){if(!road||!moor||!isAuthoredRimRiverRoad(road)||!isAuthoredTugaiMoor(moor))return false;const a=L.bottom,b=L.moor,g=gates(moor,b);return road.x*CELL_W+a[0]===moor.x*CELL_W+b[0]&&road.y*CELL_H+a[2]+1===moor.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,-1,'.')&&hatch(moor,b,1,'.')&&gates(road,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_RIVER_ROAD_GATE;}
export function riverRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===TUGAI_MOOR_ROOM;return riverRoadPair(from,to)&&riverRoadLinked(out?to:from,out?from:to)&&(!out||riverRoadAllows(s));}
export function riverRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!riverRoadTraversal(from,to,s))return false;const out=from.id===TUGAI_MOOR_ROOM,[l,r,e]=out?L.moor:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function riverRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===TUGAI_MOOR_ROOM&&at[0]===L.moor[0]&&at[1]===L.moor[2])return riverRoadLinked(road,room);}
export function riverRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,moor?:RoomDef,inbound=false):boolean|undefined{if(!at&&room.id===RIM_RIVER_ROAD_ROOM)return riverRoadLinked(room,moor);if(room.id!==TUGAI_MOOR_ROOM||at&&(at[0]!==L.moor[0]||at[1]!==L.moor[2]))return;return riverRoadGateFace(room,[L.moor[0],L.moor[2]],road)===true&&(inbound||riverRoadAllows(s));}
export function riverRoadArchive(s:Pick<SaveData,'flags'|'visited'|'bosses'|'abilities'>,road:RoomDef|undefined,moor:RoomDef|undefined,rooted:boolean){if(!rooted||!Array.isArray(s.visited)||!s.visited.includes(RIM_RIVER_ROAD_ROOM)||!s.visited.includes(TUGAI_MOOR_ROOM)||!riverRoadAllows(s)||!riverRoadLinked(road,moor))return false;const [x,y]=L.start,a=road?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road?.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';}
