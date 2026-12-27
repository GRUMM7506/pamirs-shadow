import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {CLOUD_PASTURE_ROOM,isAuthoredCloudPasture} from '../world/cloud-pasture-route';
import {RIM_CLOUD_ROAD_ROOM,RIM_CLOUD_ROAD_GATE,RIM_CLOUD_ROAD_RECEIPT,RIM_CLOUD_ROAD_LAYOUT as L,isAuthoredRimCloudRoad} from '../world/cloud-rim-road-route';
import {cloudPastureCheckpoint} from './expedition-cloud-pasture-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
type Face=readonly[number,number,number];
export function cloudRoadAllows(s:Progress){const v:unknown=s.flags['boss:khurshed'];return Array.isArray(s.abilities)&&s.abilities.includes('double')&&Array.isArray(s.bosses)&&(s.bosses.includes('khurshed')||v===true||typeof v==='number'&&Number.isFinite(v)&&v>0);}
export const cloudRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_CLOUD_ROAD_RECEIPT]===1;
export const cloudRoadPair=(a:RoomDef,b:RoomDef)=>a.id===CLOUD_PASTURE_ROOM&&b.id===RIM_CLOUD_ROAD_ROOM||b.id===CLOUD_PASTURE_ROOM&&a.id===RIM_CLOUD_ROAD_ROOM;
function hatch(d:RoomDef,[l,r,y]:Face,inward:1|-1){for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!=='.'||d.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(d:RoomDef,[l,r,y]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
export function cloudRoadLinked(road?:RoomDef,cloud?:RoomDef){if(!road||!cloud||!isAuthoredRimCloudRoad(road)||!isAuthoredCloudPasture(cloud))return false;const a=L.bottom,b=L.cloud,g=gates(cloud,b);return road.x*CELL_W+a[0]===cloud.x*CELL_W+b[0]&&road.y*CELL_H+a[2]+1===cloud.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,-1)&&hatch(cloud,b,1)&&gates(road,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.y===b[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_CLOUD_ROAD_GATE;}
export function cloudRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===CLOUD_PASTURE_ROOM;return cloudRoadPair(from,to)&&cloudRoadLinked(out?to:from,out?from:to)&&(!out||cloudRoadAllows(s));}
export function cloudRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!cloudRoadTraversal(from,to,s))return false;const out=from.id===CLOUD_PASTURE_ROOM,[l,r,e]=out?L.cloud:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function cloudRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===CLOUD_PASTURE_ROOM&&at[0]===L.cloud[0]&&at[1]===L.cloud[2])return cloudRoadLinked(road,room);}
export function cloudRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,cloud?:RoomDef,inbound=false):boolean|undefined{if(!at&&room.id===RIM_CLOUD_ROAD_ROOM)return cloudRoadLinked(room,cloud);if(room.id!==CLOUD_PASTURE_ROOM||at&&(at[0]!==L.cloud[0]||at[1]!==L.cloud[2]))return;return cloudRoadGateFace(room,[L.cloud[0],L.cloud[2]],road)===true&&(inbound||cloudRoadAllows(s));}
export function cloudRoadArchive(s:Parameters<typeof cloudPastureCheckpoint>[0]&Progress,road?:RoomDef,cloud?:RoomDef,shears?:RoomDef){if(!road||!Array.isArray(s.visited)||!s.visited.includes(RIM_CLOUD_ROAD_ROOM)||!cloudRoadAllows(s)||!cloudRoadLinked(road,cloud)||!cloudPastureCheckpoint(s,shears,cloud))return false;const[x,y]=L.start,a=road.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';}
