import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {PAMIR_TRACK07_ROOM,isAuthoredPamirTrack07} from '../world/pamir-track07-route';
import {RIM_WIND_ROAD_ROOM,RIM_WIND_ROAD_GATE,RIM_WIND_ROAD_RECEIPT,RIM_WIND_ROAD_LAYOUT as L,isAuthoredRimWindRoad} from '../world/wind-rim-road-route';
import {trackAllows} from './expedition-pamir-track-route';
type Progress=Pick<SaveData,'flags'|'abilities'|'bosses'>;
type Face=readonly[number,number,number];
export const windRoadAllows=trackAllows;
export const windRoadEarned=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_WIND_ROAD_RECEIPT]===1;
export const windRoadPair=(a:RoomDef,b:RoomDef)=>a.id===PAMIR_TRACK07_ROOM&&b.id===RIM_WIND_ROAD_ROOM||b.id===PAMIR_TRACK07_ROOM&&a.id===RIM_WIND_ROAD_ROOM;
function lane(d:RoomDef,[x,t,b]:Face,inward:1|-1){for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';}
function gates(d:RoomDef,[x,t,b]:Face){return (d.ents??[]).filter(e=>e.type==='gate'&&e.x<=x&&e.x+((e.w as number|undefined)??1)>x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);}
export function windRoadLinked(road?:RoomDef,prior?:RoomDef){
 if(!road||!prior||!isAuthoredRimWindRoad(road)||!isAuthoredPamirTrack07(prior))return false;
 const a=L.west,b=L.prior,g=gates(prior,b);
 return prior.x*CELL_W+b[0]+1===road.x*CELL_W+a[0]&&prior.y*CELL_H+b[1]===road.y*CELL_H+a[1]&&a[2]-a[1]===b[2]-b[1]&&lane(road,a,1)&&lane(prior,b,-1)&&gates(road,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.y===b[1]&&g[0]?.w===1&&g[0]?.h===b[2]-b[1]+1&&g[0]?.flag===RIM_WIND_ROAD_GATE;
}
export function windRoadTraversal(from:RoomDef,to:RoomDef,s:Progress){
 const out=from.id===PAMIR_TRACK07_ROOM;
 return windRoadPair(from,to)&&windRoadLinked(out?to:from,out?from:to)&&(!out||windRoadAllows(s));
}
export function windRoadCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:string,x:number,y:number){
 if(!windRoadTraversal(from,to,s))return false;const out=from.id===PAMIR_TRACK07_ROOM,[e,t,b]=out?L.prior:L.west;
 return dir===(out?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(out?1:-1));
}
export function windRoadGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{
 if(room.id===PAMIR_TRACK07_ROOM&&at[0]===L.prior[0]&&at[1]===L.prior[1])return windRoadLinked(road,room);
}
export function windRoadGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,prior?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_WIND_ROAD_ROOM)return windRoadLinked(room,prior);
 if(room.id!==PAMIR_TRACK07_ROOM||at&&(at[0]!==L.prior[0]||at[1]!==L.prior[1]))return;
 return windRoadGateFace(room,[L.prior[0],L.prior[1]],road)===true&&(inbound||windRoadAllows(s));
}
export function windRoadArchive(s:Pick<SaveData,'flags'|'abilities'|'bosses'|'visited'>,road:RoomDef|undefined,prior:RoomDef|undefined,rooted:boolean){
 if(!rooted||!Array.isArray(s.visited)||!s.visited.includes(RIM_WIND_ROAD_ROOM)||!s.visited.includes(PAMIR_TRACK07_ROOM)||!windRoadAllows(s)||!windRoadLinked(road,prior))return false;
 const [x,y]=L.start,a=road?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road?.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';
}
