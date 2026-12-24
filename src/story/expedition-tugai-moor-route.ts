import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {TUGAI_COTTON_ROOM,isAuthoredTugaiCotton} from '../world/cotton-route';
import {TUGAI_MOOR_ROOM,TUGAI_MOOR_GATE,MOOR_FARE_GATE,TUGAI_MOOR_LAYOUT as L,isAuthoredTugaiMoor} from '../world/moor-route';
import {cottonCheckpoint} from './expedition-tugai-cotton-route';
import type {WillowNeighbors} from './expedition-willow-checkpoint';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Archive=Parameters<typeof cottonCheckpoint>[0];
export type MoorBranch='free'|'fare';
export const MOOR_FARE_COST=6;
export function moorAllows(s:Pick<SaveData,'abilities'>):boolean{
  return Array.isArray(s.abilities)&&s.abilities.includes('double');
}
export function moorCanPay(s:Pick<SaveData,'abilities'|'coins'>):boolean{
  return moorAllows(s)&&Number.isFinite(s.coins)&&s.coins>=MOOR_FARE_COST;
}
function face(r:RoomDef,[x,t,b]:Face,inward:1|-1,flag:string):boolean{
  const gate=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  if(gate.length!==1||(gate[0]?.w??1)!==1||gate[0]?.h!==b-t+1||gate[0]?.flag!==flag)return false;
  if(r.rows[b+1]?.[x]!=='#'||r.rows[b+1]?.[x+inward]!=='#')return false;
  for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  return true;
}
export function moorLinked(moor:Neighbor,cotton:Neighbor,branch:MoorBranch='free'):boolean{
  if(!moor||!cotton||!isAuthoredTugaiMoor(moor)||!isAuthoredTugaiCotton(cotton))return false;
  const a=branch==='fare'?L.fareEast:L.east,b=branch==='fare'?L.fare:L.cotton;
  const flag=branch==='fare'?MOOR_FARE_GATE:TUGAI_MOOR_GATE;
  return moor.x*CELL_W+a[0]+1===cotton.x*CELL_W+b[0]&&moor.y*CELL_H+a[1]===cotton.y*CELL_H+b[1]&&
    a[2]-a[1]===b[2]-b[1]&&face(moor,a,-1,flag)&&face(cotton,b,1,flag);
}
export function moorPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===TUGAI_MOOR_ROOM&&b.id===TUGAI_COTTON_ROOM||a.id===TUGAI_COTTON_ROOM&&b.id===TUGAI_MOOR_ROOM;
}
/** Exact paid face is intentionally one-way even when the destination
 * grate is temporarily retracted to receive the genuine paid arrival. */
export function moorCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):MoorBranch|undefined{
  if(!moorPair(from,to))return;
  const leaving=from.id===TUGAI_MOOR_ROOM;
  if(dir!==(leaving?'r':'l'))return;
  const touches=([edge,t,b]:Face)=>y>=t&&y<=b&&(x===edge||x===edge+(leaving?1:-1));
  if(touches(leaving?L.east:L.cotton)&&moorLinked(leaving?from:to,leaving?to:from,'free'))return 'free';
  if(!leaving&&touches(L.fare)&&moorLinked(to,from,'fare'))return 'fare';
}
export function moorGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>,at:readonly[number,number]|undefined,moor:Neighbor,cotton:Neighbor):boolean|undefined{
  if(flag!==TUGAI_MOOR_GATE||!at)return;
  if(room.id===TUGAI_MOOR_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return moorAllows(s)&&moorLinked(room,cotton);
  if(room.id===TUGAI_COTTON_ROOM&&at[0]===L.cotton[0]&&at[1]===L.cotton[1])return moorAllows(s)&&moorLinked(moor,room);
}
function start(room:RoomDef):boolean{
  const [x,y]=L.start,starts=room.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y]?.[x]==='.'&&
    room.rows[y-1]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}
export function moorCheckpoint(s:Archive,moor:Neighbor,cotton:Neighbor,net:Neighbor,spoor:Neighbor,waves:Neighbor,willow:Neighbor,old:WillowNeighbors):string{
  const root=cottonCheckpoint(s,cotton,net,spoor,waves,willow,old);
  return root===TUGAI_COTTON_ROOM&&moor&&s.visited.includes(TUGAI_MOOR_ROOM)&&moorAllows(s)&&start(moor)&&moorLinked(moor,cotton)?TUGAI_MOOR_ROOM:root;
}
