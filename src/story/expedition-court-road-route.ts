import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {HISOR_WATCH_CHANGE_ROOM,isAuthoredHisorWatchChange} from '../world/expedition-hisor-watch-change';
import {HISOR_SEAL_TRIAL_READ} from '../world/expedition-hisor-seal-test';
import {HISOR_GATE_ROOM,HISOR_GATE_ALLEY,hisorGateCheckpoint} from '../world/expedition-hisor-gate';
import {HISOR_THRONE_HATCH} from '../game/hisor-throne-ending';
import {RIM_COURT_ROAD_ROOM,RIM_COURT_ROAD_GATE,RIM_COURT_ROAD_RECEIPT,RIM_COURT_ROAD_LAYOUT as L,isAuthoredRimCourtRoad} from '../world/court-rim-road-route';
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Face=readonly[number,number,number];
export const courtRoadAllows=(s:Progress)=>Array.isArray(s.abilities)&&s.abilities.includes('hook')&&s.flags[HISOR_THRONE_HATCH]===1;
export const courtRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_COURT_ROAD_RECEIPT]===1;
export const courtRoadPair=(a:RoomDef,b:RoomDef)=>a.id===HISOR_WATCH_CHANGE_ROOM&&b.id===RIM_COURT_ROAD_ROOM||b.id===HISOR_WATCH_CHANGE_ROOM&&a.id===RIM_COURT_ROAD_ROOM;
function gates(d:RoomDef,[l,r,y]:Face){return (d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
export function courtRoadLinked(road?:RoomDef,watch?:RoomDef){
 if(!road||!watch||!isAuthoredRimCourtRoad(road)||!isAuthoredHisorWatchChange(watch))return false;
 const a=L.watch,b=L.bottom,g=gates(watch,a);
 if(watch.x*CELL_W+a[0]!==road.x*CELL_W+b[0]||watch.y*CELL_H+a[2]!==road.y*CELL_H+b[2]+1||a[1]-a[0]!==b[1]-b[0])return false;
 for(let i=a[0];i<=a[1];i++)if(watch.rows[a[2]]?.[i]!=='.'||watch.rows[a[2]+1]?.[i]!=='.'||road.rows[b[2]]?.[i+b[0]-a[0]]!=='.'||road.rows[b[2]-1]?.[i+b[0]-a[0]]!=='.')return false;
 return gates(road,b).length===0&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_COURT_ROAD_GATE;
}
export function courtRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===HISOR_WATCH_CHANGE_ROOM;return courtRoadPair(from,to)&&courtRoadLinked(out?to:from,out?from:to)&&(!out||courtRoadAllows(s));}
export function courtRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!courtRoadTraversal(from,to,s))return false;const out=from.id===HISOR_WATCH_CHANGE_ROOM,[l,r,e]=out?L.watch:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function courtRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===HISOR_WATCH_CHANGE_ROOM&&at[0]===L.watch[0]&&at[1]===L.watch[2])return courtRoadLinked(road,room);}
export function courtRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,watch?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_COURT_ROAD_ROOM)return courtRoadLinked(room,watch);
 if(room.id!==HISOR_WATCH_CHANGE_ROOM||at&&(at[0]!==L.watch[0]||at[1]!==L.watch[2]))return;
 return courtRoadGateFace(room,[L.watch[0],L.watch[2]],road)===true&&(inbound||courtRoadAllows(s));
}
export function courtRoadArchive(s:Pick<SaveData,'flags'|'visited'|'abilities'>,road:RoomDef|undefined,watch:RoomDef|undefined,rooted:boolean){
 if(!rooted||!courtRoadAllows(s)||!Array.isArray(s.visited)||!s.visited.includes(HISOR_WATCH_CHANGE_ROOM)||!s.visited.includes(RIM_COURT_ROAD_ROOM)||!courtRoadLinked(road,watch))return false;
 const [x,y]=L.start,a=road?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road?.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';
}
export function courtRoadRootCheckpoint(s:SaveData,lookup:(id:string)=>RoomDef|undefined){
 const gate=hisorGateCheckpoint({...s,bosses:Array.isArray(s.bosses)?s.bosses:[]},lookup(HISOR_GATE_ROOM),lookup(HISOR_GATE_ALLEY));
 if(gate!==HISOR_GATE_ROOM)return gate;
 const watch=lookup(HISOR_WATCH_CHANGE_ROOM),read=s.flags[HISOR_SEAL_TRIAL_READ];
 const rooted=!!watch&&isAuthoredHisorWatchChange(watch)&&typeof read==='number'&&Number.isFinite(read)&&read>0&&Array.isArray(s.visited)&&s.visited.includes(HISOR_WATCH_CHANGE_ROOM);
 return courtRoadArchive(s,lookup(RIM_COURT_ROAD_ROOM),watch,rooted)?RIM_COURT_ROAD_ROOM:rooted?HISOR_WATCH_CHANGE_ROOM:gate;
}
