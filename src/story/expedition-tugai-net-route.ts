import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SPOOR_ROOM,isAuthoredSpoor} from '../world/spoor-route';
import {WAVES_ROOM,isAuthoredWaves} from '../world/waves-route';
import {TUGAI_NET_ROOM,TUGAI_NET_GATE,TUGAI_NET_LAYOUT as L,isAuthoredTugaiNet} from '../world/net-route';
import {spoorCheckpoint} from './expedition-spoor-checkpoint';
import {wavesCheckpoint} from './expedition-waves-checkpoint';
import type {WillowNeighbors} from './expedition-willow-checkpoint';

type Neighbor=RoomDef|undefined;
type Face=readonly [number,number,number];
type Archive=Parameters<typeof spoorCheckpoint>[0];
export type NetBranch='spoor'|'waves';

export function netAllows(s:Pick<SaveData,'abilities'>,branch:NetBranch):boolean{
  return branch==='waves'||Array.isArray(s.abilities)&&s.abilities.includes('double');
}
export function netPair(a:RoomDef,b:RoomDef):NetBranch|undefined{
  const other=a.id===TUGAI_NET_ROOM?b.id:b.id===TUGAI_NET_ROOM?a.id:'';
  return other===SPOOR_ROOM?'spoor':other===WAVES_ROOM?'waves':undefined;
}
function drySide(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  if(gates.length!==1||(gates[0]?.w??1)!==1||gates[0]?.h!==b-t+1||gates[0]?.flag!==TUGAI_NET_GATE)return false;
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inward]!=='#')return false;
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return true;
}
function dryHatch(room:RoomDef,[l,r,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=r;x++){
    const adjacent=room.rows[y+inward]?.[x];
    if(room.rows[y]?.[x]!=='.'||adjacent!=='.'&&!(inward===-1&&adjacent==='='))return false;
  }
  // Match the native Gate spawn defaults rather than coercing unknown entity metadata.
  return !(room.ents??[]).some(e=>{
    if(e.type!=='gate')return false;
    const h=typeof e.h==='number'?e.h:3,w=typeof e.w==='number'?e.w:1;
    return e.y<=y&&e.y+h>y&&e.x<=r&&e.x+w>l;
  });
}
export function netLinked(net:Neighbor,other:Neighbor,branch:NetBranch):boolean{
  if(!net||!other||!isAuthoredTugaiNet(net))return false;
  if(branch==='spoor'&&isAuthoredSpoor(other)){
    const a=L.east,b=L.spoor;
    return net.x*CELL_W+a[0]+1===other.x*CELL_W+b[0]&&net.y*CELL_H+a[1]===other.y*CELL_H+b[1]&&
      a[2]-a[1]===b[2]-b[1]&&drySide(net,a,-1)&&drySide(other,b,1);
  }
  if(branch==='waves'&&isAuthoredWaves(other)){
    const a=L.bottom,b=L.waves;
    return net.x*CELL_W+a[0]===other.x*CELL_W+b[0]&&net.y*CELL_H+a[2]+1===other.y*CELL_H+b[2]&&
      a[1]-a[0]===b[1]-b[0]&&dryHatch(net,a,-1)&&dryHatch(other,b,1);
  }
  return false;
}
export function netCrossing(from:RoomDef,to:RoomDef,branch:NetBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(netPair(from,to)!==branch)return false;
  const leaving=from.id===TUGAI_NET_ROOM;
  if(!netLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='spoor'){
    const [edge,t,b]=leaving?L.east:L.spoor;
    return dir===(leaving?'r':'l')&&y>=t&&y<=b&&(x===edge||x===edge+(leaving?1:-1));
  }
  const [l,r,edge]=leaving?L.bottom:L.waves;
  return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
}
export function netGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>,at:readonly[number,number]|undefined,net:Neighbor,spoor:Neighbor):boolean|undefined{
  if(flag!==TUGAI_NET_GATE||!at)return;
  if(room.id===TUGAI_NET_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return netAllows(s,'spoor')&&netLinked(room,spoor,'spoor');
  if(room.id===SPOOR_ROOM&&at[0]===L.spoor[0]&&at[1]===L.spoor[1])return netAllows(s,'spoor')&&netLinked(net,room,'spoor');
}
function start(room:RoomDef):boolean{
  const [x,y]=L.start,starts=room.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&
    room.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}
/** The new branch does not turn an arbitrary imported visited list into an
 * ability bypass. Old lawful checkpoints remain the authority; live Waves
 * passage is free and entirely independent of this archive check. */
export function netCheckpoint(s:Archive,net:Neighbor,spoor:Neighbor,waves:Neighbor,willow:Neighbor,old:WillowNeighbors):string{
  const spoke=spoorCheckpoint(s,spoor,willow,old),wave=wavesCheckpoint(s,waves,spoor,willow,old);
  const spoorRoot=spoke===SPOOR_ROOM;
  if(net&&s.visited.includes(TUGAI_NET_ROOM)&&start(net)&&
    (spoorRoot&&netLinked(net,spoor,'spoor')||wave===WAVES_ROOM&&netLinked(net,waves,'waves')))return TUGAI_NET_ROOM;
  return wave===WAVES_ROOM?WAVES_ROOM:spoke;
}
