import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {KILN_ROOM,isAuthoredKiln} from '../world/kiln-route';
import {RIM_KILN_ROAD_ROOM,RIM_KILN_ROAD_GATE,RIM_KILN_ROAD_RECEIPT,RIM_KILN_ROAD_LAYOUT as L,isAuthoredRimKilnRoad} from '../world/kiln-rim-road-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
export function kilnRoadAllows(s:Progress){const v:unknown=s.flags['boss:bronze'];return Array.isArray(s.abilities)&&s.abilities.includes('light')&&Array.isArray(s.bosses)&&(v===true||typeof v==='number'&&Number.isFinite(v)&&v>0||s.bosses.includes('bronze'));}
export const kilnRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_KILN_ROAD_RECEIPT]===1;
export const kilnRoadPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_KILN_ROAD_ROOM&&b.id===KILN_ROOM||b.id===RIM_KILN_ROAD_ROOM&&a.id===KILN_ROOM;
type Face=readonly[number,number,number];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip:string){for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y===y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function kilnRoadLinked(road?:RoomDef,kiln?:RoomDef){if(!road||!kiln||!isAuthoredRimKilnRoad(road)||!isAuthoredKiln(kiln))return false;const a=L.bottom,b=L.kiln,g=gates(kiln,b);return road.x*CELL_W+a[0]===kiln.x*CELL_W+b[0]&&road.y*CELL_H+a[2]+1===kiln.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,-1,'=')&&hatch(kiln,b,1,'.')&&gates(road,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_KILN_ROAD_GATE;}
export function kilnRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===KILN_ROOM;return kilnRoadPair(from,to)&&kilnRoadLinked(out?to:from,out?from:to)&&(!out||kilnRoadAllows(s));}
export function kilnRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!kilnRoadTraversal(from,to,s))return false;const out=from.id===KILN_ROOM,[l,r,e]=out?L.kiln:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function kilnRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===KILN_ROOM&&at[0]===L.kiln[0]&&at[1]===L.kiln[2])return kilnRoadLinked(road,room);}
export function kilnRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,kiln?:RoomDef,inbound=false):boolean|undefined{if(!at&&room.id===RIM_KILN_ROAD_ROOM)return kilnRoadLinked(room,kiln);if(room.id!==KILN_ROOM||at&&(at[0]!==L.kiln[0]||at[1]!==L.kiln[2]))return;return kilnRoadGateFace(room,[L.kiln[0],L.kiln[2]],road)===true&&(inbound||kilnRoadAllows(s));}
export function kilnRoadArchive(s:SaveData,road:RoomDef|undefined,kiln:RoomDef|undefined,rooted:boolean){if(!rooted||!Array.isArray(s.visited)||!s.visited.includes(RIM_KILN_ROAD_ROOM)||!s.visited.includes(KILN_ROOM)||!kilnRoadAllows(s)||!kilnRoadLinked(road,kiln))return false;const [x,y]=L.start,a=road?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road?.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';}
