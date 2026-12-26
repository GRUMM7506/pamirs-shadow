import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {LAKE_CHIME_ROOM,isAuthoredLakeChime} from '../world/lake-chime-route';
import {RIM_MIRROR_ROAD_ROOM,RIM_MIRROR_ROAD_GATE,RIM_MIRROR_ROAD_RECEIPT,RIM_MIRROR_ROAD_LAYOUT as L,isAuthoredRimMirrorRoad} from '../world/mirror-road-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
export function mirrorRoadAllows(s:Progress){const v:unknown=s.flags['boss:nahang'];return Array.isArray(s.abilities)&&s.abilities.includes('swim')&&s.abilities.includes('double')&&Array.isArray(s.bosses)&&(v===true||typeof v==='number'&&Number.isFinite(v)&&v>0||s.bosses.includes('nahang'));}
export const mirrorRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_MIRROR_ROAD_RECEIPT]===1;
export const mirrorRoadPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_MIRROR_ROAD_ROOM&&b.id===LAKE_CHIME_ROOM||b.id===RIM_MIRROR_ROAD_ROOM&&a.id===LAKE_CHIME_ROOM;
type Face=readonly[number,number,number];
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip:string){for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y===y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function mirrorRoadLinked(road?:RoomDef,chime?:RoomDef){if(!road||!chime||!isAuthoredRimMirrorRoad(road)||!isAuthoredLakeChime(chime))return false;const a=L.bottom,b=L.chime,g=gates(chime,b);return road.x*CELL_W+a[0]===chime.x*CELL_W+b[0]&&road.y*CELL_H+a[2]+1===chime.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,-1,'=')&&hatch(chime,b,1,'.')&&gates(road,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_MIRROR_ROAD_GATE;}
export function mirrorRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===LAKE_CHIME_ROOM;return mirrorRoadPair(from,to)&&mirrorRoadLinked(out?to:from,out?from:to)&&(!out||mirrorRoadAllows(s));}
export function mirrorRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!mirrorRoadTraversal(from,to,s))return false;const out=from.id===LAKE_CHIME_ROOM,[l,r,e]=out?L.chime:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function mirrorRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===LAKE_CHIME_ROOM&&at[0]===L.chime[0]&&at[1]===L.chime[2])return mirrorRoadLinked(road,room);}
export function mirrorRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,chime?:RoomDef,inbound=false):boolean|undefined{if(!at&&room.id===RIM_MIRROR_ROAD_ROOM)return mirrorRoadLinked(room,chime);if(room.id!==LAKE_CHIME_ROOM||at&&(at[0]!==L.chime[0]||at[1]!==L.chime[2]))return;return mirrorRoadGateFace(room,[L.chime[0],L.chime[2]],road)===true&&(inbound||mirrorRoadAllows(s));}
export function mirrorRoadArchive(s:SaveData,road:RoomDef|undefined,chime:RoomDef|undefined,rooted:boolean){if(!rooted||!Array.isArray(s.visited)||!s.visited.includes(RIM_MIRROR_ROAD_ROOM)||!s.visited.includes(LAKE_CHIME_ROOM)||!mirrorRoadAllows(s)||!mirrorRoadLinked(road,chime))return false;const [x,y]=L.start,a=road?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road?.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';}
