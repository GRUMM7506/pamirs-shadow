import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {RIM_WIND_ROAD_ROOM,isAuthoredRimWindRoad} from '../world/wind-rim-road-route';
import {RIM_WIND_END_ROOM,RIM_WIND_END_GATE,RIM_WIND_END_RECEIPT,RIM_WIND_END_LAYOUT as L,isAuthoredRimWindEnd} from '../world/wind-rim-end-route';
import {PAMIR_TRACK07_ROOM} from '../world/pamir-track07-route';
import {trackSevenCheckpoint} from './expedition-pamir-track-seven-route';
import {windRoadArchive,windRoadEarned} from './expedition-wind-road-route';
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'>;
type Face=readonly[number,number,number];
type Lookup=(id:string)=>RoomDef|undefined;
export const windEndPaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_WIND_END_RECEIPT]===1;
export const windEndLocalPaid=(s:Pick<SaveData,'flags'|'visited'>)=>windEndPaid(s)&&windRoadEarned(s)&&Array.isArray(s.visited)&&s.visited.includes(RIM_WIND_ROAD_ROOM)&&s.visited.includes(RIM_WIND_END_ROOM);
export const windEndPair=(a:RoomDef,b:RoomDef)=>a.id===RIM_WIND_ROAD_ROOM&&b.id===RIM_WIND_END_ROOM||b.id===RIM_WIND_ROAD_ROOM&&a.id===RIM_WIND_END_ROOM;
function lane(d:RoomDef,[x,t,b]:Face,inward:1|-1){for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';}
function gates(d:RoomDef,[x,t,b]:Face){return (d.ents??[]).filter(e=>e.type==='gate'&&e.x<=x&&e.x+((e.w as number|undefined)??1)>x&&e.y<=b&&e.y+((e.h as number|undefined)??1)>t);}
export function windEndLinked(end?:RoomDef,road?:RoomDef){
 if(!end||!road||!isAuthoredRimWindEnd(end)||!isAuthoredRimWindRoad(road))return false;
 const a=L.west,b=L.road,g=gates(road,b);
 return road.x*CELL_W+b[0]+1===end.x*CELL_W+a[0]&&road.y*CELL_H+b[1]===end.y*CELL_H+a[1]&&a[2]-a[1]===b[2]-b[1]&&lane(end,a,1)&&lane(road,b,-1)&&gates(end,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.y===b[1]&&g[0]?.w===1&&g[0]?.h===5&&g[0]?.flag===RIM_WIND_END_GATE;
}
export function windEndTraversal(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>){
 const out=from.id===RIM_WIND_ROAD_ROOM;return windEndPair(from,to)&&windEndLinked(out?to:from,out?from:to)&&(!out||windRoadEarned(s));
}
export function windEndCrossing(from:RoomDef,to:RoomDef,s:Pick<SaveData,'flags'>,dir:string,x:number,y:number){
 if(!windEndTraversal(from,to,s))return false;const out=from.id===RIM_WIND_ROAD_ROOM,[e,t,b]=out?L.road:L.west;
 return dir===(out?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(out?1:-1));
}
export function windEndGateFace(room:RoomDef,at:readonly[number,number],end?:RoomDef):boolean|undefined{
 if(room.id===RIM_WIND_ROAD_ROOM&&at[0]===L.road[0]&&at[1]===L.road[1])return windEndLinked(end,room);
}
export function windEndGateProof(room:RoomDef,s:Pick<SaveData,'flags'>,at:readonly[number,number]|undefined,end?:RoomDef,road?:RoomDef,inbound=false):boolean|undefined{
 if(!at&&room.id===RIM_WIND_END_ROOM)return windEndLinked(room,road);
 if(room.id!==RIM_WIND_ROAD_ROOM||at&&(at[0]!==L.road[0]||at[1]!==L.road[1]))return;
 return windEndGateFace(room,[L.road[0],L.road[1]],end)===true&&(inbound||windRoadEarned(s));
}
export function windEndSaveMounted(end?:RoomDef){
 if(!end||!isAuthoredRimWindEnd(end))return false;
 const [x,y]=L.samovar,saves=end.ents?.filter(e=>e.type==='save')??[];
 return saves.length===1&&saves[0]?.x===x&&saves[0]?.y===y&&(saves[0]?.id===undefined||saves[0]?.id===RIM_WIND_END_ROOM)&&end.rows[y-1]?.[x]==='.'&&end.rows[y]?.[x]==='.'&&end.rows[y+1]?.[x]==='#';
}
export function windEndArchive(s:Progress,end:RoomDef|undefined,road:RoomDef|undefined,rootedRoad:boolean){
 return rootedRoad&&windEndLocalPaid(s)&&windEndLinked(end,road)&&windEndSaveMounted(end);
}
// Explicit supplied world only: Continue and travel have the identical old
// Track07 root authority, never infer route history from a new paid flag.
export function windEndRootCheckpoint(s:Progress,lookup:Lookup){
 const safe:Progress={...s,abilities:Array.isArray(s.abilities)?s.abilities:[],bosses:Array.isArray(s.bosses)?s.bosses:[],visited:Array.isArray(s.visited)?s.visited:[]};
 const seven=lookup(PAMIR_TRACK07_ROOM),road=lookup(RIM_WIND_ROAD_ROOM),end=lookup(RIM_WIND_END_ROOM);
 const prior=trackSevenCheckpoint(safe,{rear:lookup('p_back'),track:lookup('p_track_01'),bowl:lookup('p_bowl'),beacon:lookup('p_star_beacon')},lookup('p_track_02'),lookup('p_track_03'),lookup('p_track_04'),lookup('p_track_05'),lookup('p_track_06'),seven);
 const roadReady=windRoadArchive(safe,road,seven,prior===PAMIR_TRACK07_ROOM);
 return windEndArchive(safe,end,road,roadReady)?RIM_WIND_END_ROOM:roadReady?RIM_WIND_ROAD_ROOM:prior;
}
export const windEndTravelReady=(s:Progress,lookup:Lookup)=>windEndRootCheckpoint(s,lookup)===RIM_WIND_END_ROOM;
