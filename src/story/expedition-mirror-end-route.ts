import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_MIRROR_ROAD_ROOM,isAuthoredRimMirrorRoad} from '../world/mirror-road-route';
import {RIM_MIRROR_END_ROOM,RIM_MIRROR_END_GATE,RIM_MIRROR_END_RECEIPT,RIM_MIRROR_END_LAYOUT as L,isAuthoredRimMirrorEnd} from '../world/mirror-end-route';
import {mirrorRoadEarned} from './expedition-mirror-road-route';
type Face=readonly[number,number,number];
export const mirrorEndPaid=(s:Pick<SaveData,'flags'>):boolean=>s.flags[RIM_MIRROR_END_RECEIPT]===1;
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip:string):boolean{for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y===y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function mirrorEndPair(a:RoomDef,b:RoomDef):boolean{return a.id===RIM_MIRROR_END_ROOM&&b.id===RIM_MIRROR_ROAD_ROOM||b.id===RIM_MIRROR_END_ROOM&&a.id===RIM_MIRROR_ROAD_ROOM;}
export function mirrorEndLinked(end?:RoomDef,road?:RoomDef):boolean{
 if(!end||!road||!isAuthoredRimMirrorEnd(end)||!isAuthoredRimMirrorRoad(road))return false;
 const a=L.bottom,b=L.road,g=gates(road,b);
 return end.x*CELL_W+a[0]===road.x*CELL_W+b[0]&&end.y*CELL_H+a[2]+1===road.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(end,a,-1,'=')&&hatch(road,b,1,'.')&&gates(end,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_MIRROR_END_GATE;
}
export function mirrorEndTraversal(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>):boolean{const out=from.id===RIM_MIRROR_ROAD_ROOM;return mirrorEndPair(from,to)&&mirrorEndLinked(out?to:from,out?from:to)&&(!out||mirrorRoadEarned(s));}
export function mirrorEndCrossing(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(!mirrorEndTraversal(from,to,s))return false;const out=from.id===RIM_MIRROR_ROAD_ROOM,[l,r,e]=out?L.road:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));
}
export function mirrorEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{if(room.id===RIM_MIRROR_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return mirrorEndLinked(end,room);}
export function mirrorEndGateProof(room:RoomDef,s:Pick<SaveData,'flags'>,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false):boolean|undefined{
 const face=[L.road[0],L.road[2]] as const;if(!at&&room.id===RIM_MIRROR_END_ROOM)return mirrorEndLinked(room,road);
 if(room.id!==RIM_MIRROR_ROAD_ROOM||at&&(at[0]!==face[0]||at[1]!==face[1]))return undefined;
 return mirrorEndGateFace(room,face,end)===true&&(inbound||mirrorRoadEarned(s));
}
export function mirrorEndArchive(s:SaveData,end:RoomDef|undefined,road:RoomDef|undefined,rootedRoad:boolean):boolean{
 if(!rootedRoad||!Array.isArray(s.visited)||!s.visited.includes(RIM_MIRROR_END_ROOM)||!s.visited.includes(RIM_MIRROR_ROAD_ROOM)||!mirrorRoadEarned(s)||!mirrorEndLinked(end,road))return false;
 const [x,y]=L.start,a=end?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&end?.rows[y-1]?.[x]==='.'&&end.rows[y]?.[x]==='.'&&end.rows[y+1]?.[x]==='#';
}
