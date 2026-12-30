import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {UNDER_CUT_ROOM,isAuthoredUnderCut} from '../world/under-cut-route';
import {RIM_ECHO_ROAD_ROOM,RIM_ECHO_ROAD_GATE,RIM_ECHO_ROAD_RECEIPT,RIM_ECHO_ROAD_LAYOUT as L,isAuthoredRimEchoRoad} from '../world/echo-rim-road-route';
type Progress=Pick<SaveData,'abilities'>;
type Face=readonly[number,number,number];
export const echoRoadAllows=(s:Progress)=>Array.isArray(s.abilities)&&s.abilities.includes('light')&&s.abilities.includes('hook');
export const echoRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_ECHO_ROAD_RECEIPT]===1;
export const echoRoadPair=(a:RoomDef,b:RoomDef)=>a.id===UNDER_CUT_ROOM&&b.id===RIM_ECHO_ROAD_ROOM||b.id===UNDER_CUT_ROOM&&a.id===RIM_ECHO_ROAD_ROOM;
function hatch(d:RoomDef,[l,r,y]:Face,inward:1|-1){for(let x=l;x<=r;x++)if(d.rows[y]?.[x]!=='.'||d.rows[y+inward]?.[x]!=='.')return false;return true;}
function gates(d:RoomDef,[l,r,y]:Face){return(d.ents??[]).filter(e=>e.type==='gate'&&e.x<=r&&e.x+((e.w as number|undefined)??1)>l&&e.y<=y&&e.y+((e.h as number|undefined)??1)>y);}
export function echoRoadLinked(road?:RoomDef,cut?:RoomDef){
 if(!road||!cut||!isAuthoredRimEchoRoad(road)||!isAuthoredUnderCut(cut))return false;
 const a=L.cut,b=L.top,g=gates(cut,a);
 return cut.x*CELL_W+a[0]===road.x*CELL_W+b[0]&&cut.y*CELL_H+a[2]+1===road.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(cut,a,-1)&&hatch(road,b,1)&&L.cutTreads.every(f=>[73,74,75,76].every(x=>cut.rows[f]?.[x]==='='))&&L.entryTreads.every(f=>[13,14,15,16].every(x=>road.rows[f]?.[x]==='='))&&gates(road,b).length===0&&g.length===1&&g[0]?.x===a[0]&&g[0]?.y===a[2]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_ECHO_ROAD_GATE;
}
export function echoRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){const out=from.id===UNDER_CUT_ROOM;return echoRoadPair(from,to)&&echoRoadLinked(out?to:from,out?from:to)&&(!out||echoRoadAllows(s));}
export function echoRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){if(!echoRoadTraversal(from,to,s))return false;const out=from.id===UNDER_CUT_ROOM,[l,r,e]=out?L.cut:L.top;return dir===(out?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(out?1:-1));}
export function echoRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===UNDER_CUT_ROOM&&at[0]===L.cut[0]&&at[1]===L.cut[2])return echoRoadLinked(road,room);}
export function echoRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,cut?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_ECHO_ROAD_ROOM)return echoRoadLinked(room,cut);
 if(room.id!==UNDER_CUT_ROOM||!at||at[0]!==L.cut[0]||at[1]!==L.cut[2])return;
 return echoRoadGateFace(room,at,road)===true&&(inbound||echoRoadAllows(s));
}
export function echoRoadArchive(s:Pick<SaveData,'abilities'|'visited'>,road?:RoomDef,cut?:RoomDef,rooted=false){
 if(!rooted||!road||!echoRoadAllows(s)||!Array.isArray(s.visited)||!s.visited.includes(UNDER_CUT_ROOM)||!s.visited.includes(RIM_ECHO_ROAD_ROOM)||!echoRoadLinked(road,cut))return false;
 const[x,y]=L.start,a=road.ents?.filter(e=>e.type==='start')??[];
 return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';
}
