import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_NEON_ROAD_ROOM,isAuthoredRimNeonRoad} from '../world/neon-rim-road-route';
import {RIM_NEON_END_ROOM,RIM_NEON_END_GATE,RIM_NEON_END_RECEIPT,RIM_NEON_END_LAYOUT as L,isAuthoredRimNeonEnd} from '../world/neon-rim-end-route';
import {neonRoadArchive,neonRoadEarned} from './expedition-neon-road-route';
type Face=readonly[number,number,number];type Lookup=(id:string)=>RoomDef|undefined;
type Progress=Parameters<typeof neonRoadArchive>[0];
export const neonEndPaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_NEON_END_RECEIPT]===1;
export const neonEndApproach=(s:Pick<SaveData,'flags'>,actualPreview=false)=>neonRoadEarned(s)||actualPreview===true;
export const neonEndLocalVisit=(s:Pick<SaveData,'flags'|'visited'>,actualPreview=false)=>neonEndApproach(s,actualPreview)&&Array.isArray(s.visited)&&s.visited.includes(RIM_NEON_ROAD_ROOM)&&s.visited.includes(RIM_NEON_END_ROOM);
export const neonEndLocalPaid=(s:Pick<SaveData,'flags'|'visited'>)=>neonEndPaid(s)&&neonEndLocalVisit(s);
export const neonEndPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_NEON_ROAD_ROOM&&b.id===RIM_NEON_END_ROOM||b.id===RIM_NEON_ROAD_ROOM&&a.id===RIM_NEON_END_ROOM;
function lane(d:RoomDef,[x,t,b]:Face,inward:1|-1){for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';}
function gates(d:RoomDef,[x,t,b]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=x&&e.x+((e.w as number|undefined)??1)>x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);}
function treads(d:RoomDef,[l,r]:readonly[number,number],fs:readonly number[]){for(const f of fs)for(let x=l;x<=r;x++)if(d.rows[f]?.[x]!=='=')return false;return true;}
export function neonEndLinked(end?:RoomDef,road?:RoomDef){
 if(!end||!road||!isAuthoredRimNeonEnd(end)||!isAuthoredRimNeonRoad(road))return false;
 const a=L.road,b=L.west,g=gates(road,a);
 return road.x*CELL_W+a[0]+1===end.x*CELL_W+b[0]&&road.y*CELL_H+a[1]===end.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&lane(road,a,-1)&&lane(end,b,1)&&gates(end,b).length===0&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[1]&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_NEON_END_GATE&&treads(end,L.shaftA,L.treadsA)&&treads(end,L.shaftB,L.treadsB)&&treads(end,L.shaftC,L.treadsC);
}
export function neonEndTraversal(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,actualPreview=false){const out=from.id===RIM_NEON_ROAD_ROOM;return neonEndPair(from,to)&&neonEndLinked(out?to:from,out?from:to)&&(!out||neonEndApproach(s,actualPreview));}
export function neonEndCrossing(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,dir:string,x:number,y:number,actualPreview=false){if(!neonEndTraversal(from,to,s,actualPreview))return false;const out=from.id===RIM_NEON_ROAD_ROOM,[e,t,b]=out?L.road:L.west;return dir===(out?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(out?1:-1));}
export function neonEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{if(room.id===RIM_NEON_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return neonEndLinked(end,room);}
export function neonEndGateProof(room:RoomDef,s:Pick<SaveData,'flags'>,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false,actualPreview=false):boolean|undefined{
 if(!at&&room.id===RIM_NEON_END_ROOM)return neonEndLinked(room,road);
 if(room.id!==RIM_NEON_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[1]))return;
 return neonEndGateFace(room,[L.road[0],L.road[1]],end)===true&&(inbound||neonEndApproach(s,actualPreview));
}
export function neonEndSaveMounted(end?:RoomDef){
 if(!end||!isAuthoredRimNeonEnd(end))return false;
 const[x,y]=L.samovar,a=end.ents?.filter(e=>e.type==='save')??[];
 if(a.length!==1||a[0]?.x!==x||a[0]?.y!==y||(a[0]?.id!==undefined&&a[0]?.id!==RIM_NEON_END_ROOM))return false;
 for(let j=y-4;j<=y;j++)for(let i=x-3;i<=x+4;i++)if(end.rows[j]?.[i]!=='.')return false;
 for(let i=x-3;i<=x+4;i++)if(end.rows[y+1]?.[i]!=='#')return false;
 return true;
}
export function neonEndArchive(s:Progress,end:RoomDef|undefined,road:RoomDef|undefined,rootedRoad:boolean){return rootedRoad&&neonEndLocalPaid(s)&&neonEndLinked(end,road)&&neonEndSaveMounted(end);}
export function neonEndTravelReady(s:Progress,lookup:Lookup){const road=lookup(RIM_NEON_ROAD_ROOM);return neonEndArchive(s,lookup(RIM_NEON_END_ROOM),road,neonRoadArchive(s,road,lookup('c_last_call')));}
