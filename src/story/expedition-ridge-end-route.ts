import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_RIDGE_ROOM,isAuthoredRimRidge} from '../world/ridge-route';
import {RIM_RIDGE_END_ROOM,RIM_RIDGE_END_GATE,RIM_RIDGE_PAYOFF,RIM_RIDGE_END_LAYOUT as L,isAuthoredRimRidgeEnd} from '../world/ridge-end-route';
import {ridgeEarned} from './expedition-ridge-route';
type Face=readonly[number,number,number];
export const ridgeEndPaid=(s:Pick<SaveData,'flags'>):boolean=>s.flags[RIM_RIDGE_PAYOFF]===1;
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip:string):boolean{for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y===y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function ridgeEndPair(a:RoomDef,b:RoomDef):boolean{return a.id===RIM_RIDGE_END_ROOM&&b.id===RIM_RIDGE_ROOM||b.id===RIM_RIDGE_END_ROOM&&a.id===RIM_RIDGE_ROOM;}
export function ridgeEndLinked(end?:RoomDef,road?:RoomDef):boolean{
 if(!end||!road||!isAuthoredRimRidgeEnd(end)||!isAuthoredRimRidge(road))return false;
 const a=L.bottom,b=L.road,g=gates(road,b);
 return end.x*CELL_W+a[0]===road.x*CELL_W+b[0]&&end.y*CELL_H+a[2]+1===road.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(end,a,-1,'=')&&hatch(road,b,1,'.')&&gates(end,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_RIDGE_END_GATE;
}
export function ridgeEndTraversal(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>):boolean{const out=from.id===RIM_RIDGE_ROOM;return ridgeEndPair(from,to)&&ridgeEndLinked(out?to:from,out?from:to)&&(!out||ridgeEarned(s));}
export function ridgeEndCrossing(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(!ridgeEndTraversal(from,to,s))return false;const out=from.id===RIM_RIDGE_ROOM,[l,r,e]=out?L.road:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));
}
export function ridgeEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{if(room.id===RIM_RIDGE_ROOM&&at[0]===L.road[0]&&at[1]===L.road[2])return ridgeEndLinked(end,room);}
export function ridgeEndGateProof(room:RoomDef,s:Pick<SaveData,'flags'>,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false):boolean|undefined{
 const face=[L.road[0],L.road[2]] as const;if(!at&&room.id===RIM_RIDGE_END_ROOM)return ridgeEndLinked(room,road);
 if(room.id!==RIM_RIDGE_ROOM||at&&(at[0]!==face[0]||at[1]!==face[1]))return undefined;
 return ridgeEndGateFace(room,face,end)===true&&(inbound||ridgeEarned(s));
}
export function ridgeEndArchive(s:SaveData,end:RoomDef|undefined,road:RoomDef|undefined,rootedRoad:boolean):boolean{
 if(!rootedRoad||!Array.isArray(s.visited)||!s.visited.includes(RIM_RIDGE_END_ROOM)||!s.visited.includes(RIM_RIDGE_ROOM)||!ridgeEarned(s)||!ridgeEndLinked(end,road))return false;
 const [x,y]=L.start,a=end?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&end?.rows[y-1]?.[x]==='.'&&end.rows[y]?.[x]==='.'&&end.rows[y+1]?.[x]==='#';
}
