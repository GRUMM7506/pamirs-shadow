import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {TUGAI_NET_ROOM,isAuthoredTugaiNet} from '../world/net-route';
import {TUGAI_COTTON_ROOM,TUGAI_COTTON_GATE,TUGAI_COTTON_LAYOUT as L,isAuthoredTugaiCotton} from '../world/cotton-route';
import {netCheckpoint} from './expedition-tugai-net-route';
import type {WillowNeighbors} from './expedition-willow-checkpoint';
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Archive=Parameters<typeof netCheckpoint>[0];
export const COTTON_PASS='t_cotton_pass';
export function cottonPassEarned(s:Pick<SaveData,'flags'|'visited'>):boolean{
  return s.flags[COTTON_PASS]===1&&Array.isArray(s.visited)&&s.visited.includes(TUGAI_COTTON_ROOM);
}
export function cottonAllows(s:Pick<SaveData,'abilities'>):boolean{
  return Array.isArray(s.abilities)&&s.abilities.includes('double');
}
function face(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  const gate=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  if(gate.length!==1||(gate[0]?.w??1)!==1||gate[0]?.h!==b-t+1||gate[0]?.flag!==TUGAI_COTTON_GATE)return false;
  if(r.rows[b+1]?.[x]!=='#'||r.rows[b+1]?.[x+inward]!=='#')return false;
  for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  return true;
}
export function cottonLinked(cotton:Neighbor,net:Neighbor):boolean{
  if(!cotton||!net||!isAuthoredTugaiCotton(cotton)||!isAuthoredTugaiNet(net))return false;
  const a=L.east,b=L.net;
  return cotton.x*CELL_W+a[0]+1===net.x*CELL_W+b[0]&&cotton.y*CELL_H+a[1]===net.y*CELL_H+b[1]&&
    a[2]-a[1]===b[2]-b[1]&&face(cotton,a,-1)&&face(net,b,1);
}
export function cottonPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===TUGAI_COTTON_ROOM&&b.id===TUGAI_NET_ROOM||a.id===TUGAI_NET_ROOM&&b.id===TUGAI_COTTON_ROOM;
}
export function cottonCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!cottonPair(from,to))return false;
  const leaving=from.id===TUGAI_COTTON_ROOM;
  if(!cottonLinked(leaving?from:to,leaving?to:from))return false;
  const [edge,t,b]=leaving?L.east:L.net;
  return dir===(leaving?'r':'l')&&y>=t&&y<=b&&(x===edge||x===edge+(leaving?1:-1));
}
export function cottonGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>,at:readonly[number,number]|undefined,cotton:Neighbor,net:Neighbor):boolean|undefined{
  if(flag!==TUGAI_COTTON_GATE||!at)return;
  if(room.id===TUGAI_COTTON_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])
    return cottonAllows(s)&&cottonLinked(room,net);
  if(room.id===TUGAI_NET_ROOM&&at[0]===L.net[0]&&at[1]===L.net[1])
    return cottonAllows(s)&&cottonLinked(cotton,room);
}
function start(room:RoomDef):boolean{
  const [x,y]=L.start,starts=room.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y]?.[x]==='.'&&
    room.rows[y-1]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}
export function cottonCheckpoint(s:Archive,cotton:Neighbor,net:Neighbor,spoor:Neighbor,waves:Neighbor,willow:Neighbor,old:WillowNeighbors):string{
  const root=netCheckpoint(s,net,spoor,waves,willow,old);
  return root===TUGAI_NET_ROOM&&cotton&&s.visited.includes(TUGAI_COTTON_ROOM)&&
    cottonAllows(s)&&start(cotton)&&cottonLinked(cotton,net)?TUGAI_COTTON_ROOM:root;
}
