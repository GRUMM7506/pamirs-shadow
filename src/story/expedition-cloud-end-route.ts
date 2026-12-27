import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_CLOUD_ROAD_ROOM,isAuthoredRimCloudRoad} from '../world/cloud-rim-road-route';
import {RIM_CLOUD_END_ROOM,RIM_CLOUD_END_GATE,RIM_CLOUD_END_RECEIPT,RIM_CLOUD_END_LAYOUT as L,isAuthoredRimCloudEnd} from '../world/cloud-rim-end-route';
import {cloudRoadArchive,cloudRoadEarned} from './expedition-cloud-road-route';
type Face=readonly[number,number,number];type Lookup=(id:string)=>RoomDef|undefined;
type Progress=Parameters<typeof cloudRoadArchive>[0];
export const cloudEndPaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_CLOUD_END_RECEIPT]===1;
export const cloudEndLocalPaid=(s:Pick<SaveData,'flags'|'visited'>)=>cloudEndPaid(s)&&cloudRoadEarned(s)&&Array.isArray(s.visited)&&s.visited.includes(RIM_CLOUD_ROAD_ROOM)&&s.visited.includes(RIM_CLOUD_END_ROOM);
export const cloudEndPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_CLOUD_ROAD_ROOM&&b.id===RIM_CLOUD_END_ROOM||b.id===RIM_CLOUD_ROAD_ROOM&&a.id===RIM_CLOUD_END_ROOM;
function hatch(d:RoomDef,[l,r,y]:Face,inward:1|-1){for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!=='.'||d.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(d:RoomDef,[l,r,y]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
function tread(d:RoomDef,l:number,r:number,f:number){for(let x=l;x<=r;x++)if(d.rows[f]?.[x]!=='=')return false;return true;}
export function cloudEndLinked(end?:RoomDef,road?:RoomDef){
 if(!end||!road||!isAuthoredRimCloudEnd(end)||!isAuthoredRimCloudRoad(road))return false;
 const a=L.road,b=L.bottom,g=gates(road,a);
 return road.x*CELL_W+a[0]===end.x*CELL_W+b[0]&&road.y*CELL_H+a[2]===end.y*CELL_H+b[2]+1&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,1)&&hatch(end,b,-1)&&gates(end,b).length===0&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_CLOUD_END_GATE&&L.roadTreads.every(f=>tread(road,a[0],a[1],f))&&tread(end,...L.bridge);
}
export function cloudEndTraversal(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>){const out=from.id===RIM_CLOUD_ROAD_ROOM;return cloudEndPair(from,to)&&cloudEndLinked(out?to:from,out?from:to)&&(!out||cloudRoadEarned(s));}
export function cloudEndCrossing(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,dir:string,x:number,y:number){if(!cloudEndTraversal(from,to,s))return false;const out=from.id===RIM_CLOUD_ROAD_ROOM,[l,r,e]=out?L.road:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));}
export function cloudEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{if(room.id===RIM_CLOUD_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return cloudEndLinked(end,room);}
export function cloudEndGateProof(room:RoomDef,s:Pick<SaveData,'flags'>,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false):boolean|undefined{if(!at&&room.id===RIM_CLOUD_END_ROOM)return cloudEndLinked(room,road);if(room.id!==RIM_CLOUD_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[2]))return;return cloudEndGateFace(room,[L.road[0],L.road[2]],end)===true&&(inbound||cloudRoadEarned(s));}
export function cloudEndSaveMounted(end?:RoomDef){
 if(!end||!isAuthoredRimCloudEnd(end))return false;
 const[x,y]=L.samovar,a=end.ents?.filter(e=>e.type==='save')??[];
 if(a.length!==1||a[0]?.x!==x||a[0]?.y!==y||(a[0]?.id!==undefined&&a[0]?.id!==RIM_CLOUD_END_ROOM))return false;
 // Entire projecting roof and table, not only the body: conservative 8×5.
 for(let j=y-4;j<=y;j++)for(let i=x-3;i<=x+4;i++)if(end.rows[j]?.[i]!=='.')return false;
 for(let i=x-3;i<=x+4;i++)if(end.rows[y+1]?.[i]!=='#')return false;
 return true;
}
export function cloudEndArchive(s:Progress,end:RoomDef|undefined,road:RoomDef|undefined,rootedRoad:boolean){return rootedRoad&&cloudEndLocalPaid(s)&&cloudEndLinked(end,road)&&cloudEndSaveMounted(end);}
export function cloudEndTravelReady(s:Progress,lookup:Lookup){const road=lookup(RIM_CLOUD_ROAD_ROOM);return cloudEndArchive(s,lookup(RIM_CLOUD_END_ROOM),road,cloudRoadArchive(s,road,lookup('a_cloud'),lookup('a_shears')));}
