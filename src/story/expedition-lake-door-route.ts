import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {HOME,isExpeditionHomeStairs} from '../world/flooded-home';
import {STAIRS_ROOM} from '../world/expedition-home-stairs';
import {WATERLINE_ROCK_ROOM,isAuthoredWaterlineRock,waterlineRockCheckpoint} from '../world/expedition-waterline-rock';
import {LAKE_DOOR_ROOM,LAKE_DOOR_GATE,LAKE_DOOR_LAYOUT as L,isAuthoredLakeDoor} from '../world/lake-door';
export const LAKE_DOOR_ROOM_PROOF='design:room';
export const LAKE_DOOR_WEST_PROOF='design:west';
type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'>;
type Face=readonly[number,number,number];
export type LakeDoorBranch='rock'|'stairs';

export function lakeDoorPositive(v:unknown):boolean{
  return v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
}
export function lakeDoorHookAllowed(s:Progress):boolean{return lakeDoorPositive(s.flags[HOME.quest]);}
export function lakeDoorRoomOpened(s:Progress):boolean{return lakeDoorPositive(s.flags[LAKE_DOOR_ROOM_PROOF]);}
export function lakeDoorAllows(s:Progress):boolean{return lakeDoorRoomOpened(s)&&lakeDoorPositive(s.flags[LAKE_DOOR_WEST_PROOF]);}
export function lakeDoorHookMounted(room:RoomDef):boolean{
  if(!isExpeditionHomeStairs(room))return false;
  const [x,y]=L.hook,hooks=room.ents?.filter(e=>e.type==='lakeDoorHook')??[];
  return hooks.length===1&&hooks[0]?.x===x&&hooks[0]?.y===y&&
    room.rows[y-1]?.[x]==='.'&&room.rows[y]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}
export function lakeDoorPair(a:RoomDef,b:RoomDef):LakeDoorBranch|undefined{
  const id=a.id===LAKE_DOOR_ROOM?b.id:b.id===LAKE_DOOR_ROOM?a.id:'';
  return id===WATERLINE_ROCK_ROOM?'rock':id===STAIRS_ROOM?'stairs':undefined;
}
function gate(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===LAKE_DOOR_GATE;
}
function dryFace(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return room.rows[b+1]?.[x]==='#'&&room.rows[b+1]?.[x+inward]==='#'&&room.rows[t-1]?.[x]==='#'&&gate(room,x,t,1,b-t+1);
}
function hatch(room:RoomDef,[l,r,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=r;x++){
    if(room.rows[y]?.[x]!=='.'||room.rows[y+inward]?.[x]!=='.')return false;
  }
  return gate(room,l,y,r-l+1,1);
}
function authoredRock(r:RoomDef):boolean{return isAuthoredWaterlineRock(r)&&r.x===-32&&r.y===-13;}
export function lakeDoorLinked(door?:RoomDef,other?:RoomDef,branch?:LakeDoorBranch):boolean{
  if(!door||!other||!isAuthoredLakeDoor(door))return false;
  branch??=other.id===WATERLINE_ROCK_ROOM?'rock':other.id===STAIRS_ROOM?'stairs':undefined;
  if(branch==='rock'&&authoredRock(other)){
    const a=L.rock,b=L.roof;
    return other.x*CELL_W+a[0]===door.x*CELL_W+b[0]&&other.y*CELL_H+a[2]+1===door.y*CELL_H+b[2]&&
      a[1]-a[0]===b[1]-b[0]&&hatch(other,a,-1)&&hatch(door,b,1);
  }
  if(branch==='stairs'&&isExpeditionHomeStairs(other)){
    const a=L.east,b=L.stairs;
    return door.x*CELL_W+a[0]+1===other.x*CELL_W+b[0]&&door.y*CELL_H+a[1]===other.y*CELL_H+b[1]&&
      a[2]-a[1]===b[2]-b[1]&&dryFace(door,a,-1)&&dryFace(other,b,1);
  }
  return false;
}
export function lakeDoorCrossing(from:RoomDef,to:RoomDef,branch:LakeDoorBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(lakeDoorPair(from,to)!==branch)return false;
  const leaving=from.id===LAKE_DOOR_ROOM;
  if(!lakeDoorLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='rock'){
    const [l,r,e]=leaving?L.roof:L.rock;
    return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(leaving?-1:1));
  }
  const [e,t,b]=leaving?L.east:L.stairs;
  return dir===(leaving?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(leaving?1:-1));
}
export function lakeDoorGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number],neighbors?:{door?:RoomDef;rock?:RoomDef;stairs?:RoomDef}):boolean|undefined{
  if(flag!==LAKE_DOOR_GATE)return;
  if(!at){
    if(room.id===WATERLINE_ROCK_ROOM)return lakeDoorAllows(s)&&lakeDoorLinked(neighbors?.door,room,'rock');
    if(room.id===STAIRS_ROOM)return lakeDoorAllows(s)&&lakeDoorLinked(neighbors?.door,room,'stairs');
    if(room.id===LAKE_DOOR_ROOM)return lakeDoorAllows(s)&&(lakeDoorLinked(room,neighbors?.rock,'rock')||lakeDoorLinked(room,neighbors?.stairs,'stairs'));
    return;
  }
  const same=(x:number,y:number)=>at[0]===x&&at[1]===y;
  if(room.id===WATERLINE_ROCK_ROOM&&same(L.rock[0],L.rock[2]))return lakeDoorAllows(s)&&lakeDoorLinked(neighbors?.door,room,'rock');
  if(room.id===STAIRS_ROOM&&same(L.stairs[0],L.stairs[1]))return lakeDoorAllows(s)&&lakeDoorLinked(neighbors?.door,room,'stairs');
  if(room.id===LAKE_DOOR_ROOM&&same(L.roof[0],L.roof[2]))return lakeDoorAllows(s)&&lakeDoorLinked(room,neighbors?.rock,'rock');
  if(room.id===LAKE_DOOR_ROOM&&same(L.east[0],L.east[1]))return lakeDoorAllows(s)&&lakeDoorLinked(room,neighbors?.stairs,'stairs');
  return undefined;
}
function dryStart(room:RoomDef):boolean{
  const [x,y]=L.start,starts=room.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y-1]?.[x]==='.'&&
    room.rows[y]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}
/** A new dry bedroom address is never an old flooded checkpoint bypass.
 * Either genuine previously reachable neighbor can independently root it. */
export function lakeDoorCheckpoint(s:Archive,door?:RoomDef,rock?:RoomDef,stairs?:RoomDef,prior?:RoomDef):string{
  const visited=Array.isArray(s.visited)?s.visited:[];
  const kit=Array.isArray(s.abilities)&&Array.isArray(s.bosses);
  const rockRoot=kit&&!!rock&&authoredRock(rock)&&visited.includes(WATERLINE_ROCK_ROOM)&&
    waterlineRockCheckpoint(s)===WATERLINE_ROCK_ROOM;
  const stairsRoot=kit&&s.abilities.includes('swim')&&!!stairs&&isExpeditionHomeStairs(stairs)&&
    visited.includes(STAIRS_ROOM)&&lakeDoorHookAllowed(s)&&lakeDoorPositive(s.flags[HOME.kitchen]);
  if(door&&visited.includes(LAKE_DOOR_ROOM)&&lakeDoorAllows(s)&&dryStart(door)&&
    ((rockRoot&&lakeDoorLinked(door,rock,'rock'))||(stairsRoot&&lakeDoorLinked(door,stairs,'stairs'))))return LAKE_DOOR_ROOM;
  if(prior&&prior.id!==LAKE_DOOR_ROOM&&visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(stairsRoot)return STAIRS_ROOM;
  if(rockRoot)return WATERLINE_ROCK_ROOM;
  return 'l_cave';
}
