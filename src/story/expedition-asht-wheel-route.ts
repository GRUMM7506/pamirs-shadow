import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SHEARS_ROOM,SHEARS_LAYOUT,isAuthoredShears} from '../world/shears-route';
import {BROKEN_SPUR_ROOM,brokenSpurCheckpoint,isAuthoredBrokenSpur} from '../world/expedition-broken-spur';
import {ASHT_WHEEL_ROOM,ASHT_WHEEL_GATE,ASHT_WHEEL_LAYOUT as L,isAuthoredAshtWheel} from '../world/asht-wheel-route';
import {shearsCheckpoint,shearsCheckpointFallback} from './expedition-shears-route';
import type {SaltStepNeighbors} from './expedition-salt-step-route';
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
type Progress=Pick<SaveData,'flags'>;
type Archive=Parameters<typeof shearsCheckpoint>[0];
export type AshtWheelBranch='shears'|'spur';
type Address=typeof ASHT_WHEEL_ROOM|typeof SHEARS_ROOM|typeof BROKEN_SPUR_ROOM;
export type WheelAddresses=Readonly<Partial<Record<Address,Stand>>>;
export function wheelAllows(s:Progress):boolean{
  const v:unknown=s.flags[ASHT_WHEEL_GATE];
  return v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
}
function authoredSpur(r:RoomDef):boolean{return isAuthoredBrokenSpur(r)&&r.x===-30&&r.y===-17;}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!=='.')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===ASHT_WHEEL_GATE;
}
export function ashtWheelPair(a:RoomDef,b:RoomDef):AshtWheelBranch|undefined{
  const other=a.id===ASHT_WHEEL_ROOM?b.id:b.id===ASHT_WHEEL_ROOM?a.id:'';
  return other===SHEARS_ROOM?'shears':other===BROKEN_SPUR_ROOM?'spur':undefined;
}
export function ashtWheelLinked(wheel:Neighbor,other:Neighbor,branch:AshtWheelBranch):boolean{
  if(!wheel||!other||!isAuthoredAshtWheel(wheel))return false;
  if(branch==='shears'&&isAuthoredShears(other)){
    const a=L.roof,b=L.shears;
    return wheel.x*CELL_W+a[0]===other.x*CELL_W+b[0]&&wheel.y*CELL_H+a[2]===other.y*CELL_H+b[2]+1&&
      a[1]-a[0]===b[1]-b[0]&&hatch(wheel,a,1)&&hatch(other,b,-1);
  }
  if(branch==='spur'&&authoredSpur(other)){
    const a=L.bottom,b=L.spur;
    return wheel.x*CELL_W+a[0]===other.x*CELL_W+b[0]&&wheel.y*CELL_H+a[2]+1===other.y*CELL_H+b[2]&&
      a[1]-a[0]===b[1]-b[0]&&hatch(wheel,a,-1)&&hatch(other,b,1);
  }
  return false;
}
export function ashtWheelCrossing(from:RoomDef,to:RoomDef,branch:AshtWheelBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(ashtWheelPair(from,to)!==branch)return false;
  const leaving=from.id===ASHT_WHEEL_ROOM;
  if(!ashtWheelLinked(leaving?from:to,leaving?to:from,branch))return false;
  const f=branch==='shears'?(leaving?L.roof:L.shears):(leaving?L.bottom:L.spur);
  const [l,r,edge]=f,up=branch==='shears'?leaving:!leaving;
  return dir===(up?'u':'d')&&x>=l&&x<=r&&(y===edge||y===edge+(up?-1:1));
}
export type WheelNeighbors={wheel:Neighbor;shears:Neighbor;spur:Neighbor;satchel:Neighbor};
export function ashtWheelHatch(room:RoomDef,at:readonly[number,number],neighbors:WheelNeighbors):boolean|undefined{
  const same=(f:Face)=>at[0]===f[0]&&at[1]===f[2];
  if(room.id===ASHT_WHEEL_ROOM){
    if(same(L.roof))return ashtWheelLinked(room,neighbors.shears,'shears');
    if(same(L.bottom))return ashtWheelLinked(room,neighbors.spur,'spur');
  }
  if(room.id===SHEARS_ROOM&&same(L.shears))return ashtWheelLinked(neighbors.wheel,room,'shears');
  if(room.id===BROKEN_SPUR_ROOM&&same(L.spur))return ashtWheelLinked(neighbors.wheel,room,'spur');
}
export function ashtWheelGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,neighbors:WheelNeighbors):boolean|undefined{
  if(flag!==ASHT_WHEEL_GATE||!at)return;
  const hatch=ashtWheelHatch(room,at,neighbors);
  return hatch===undefined?undefined:wheelAllows(s)&&hatch;
}
function supported(r:Neighbor,[x,y]:Stand,board=false):boolean{
  return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&
    (r.rows[y+1]?.[x]==='#'||board&&r.rows[y+1]?.[x]==='=');
}
function uniqueStart(r:Neighbor,[x,y]:Stand,board=false):boolean{
  const starts=r?.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&supported(r,[x,y],board);
}
/** Old lawful roots anchor a non-cyclic visited graph. The new West-only
 * loop cannot turn a fabricated isolated visit into an archive address. */
export function ashtWheelCheckpoints(s:Archive,n:WheelNeighbors):WheelAddresses{
  const known=(id:string)=>Array.isArray(s.visited)&&s.visited.includes(id);
  const out:Partial<Record<Address,Stand>>={};
  const oldShears=shearsCheckpoint(s,n.satchel,n.shears);
  if(oldShears)out[SHEARS_ROOM]=oldShears;
  if(n.spur&&authoredSpur(n.spur)&&known(BROKEN_SPUR_ROOM)&&brokenSpurCheckpoint(s)===BROKEN_SPUR_ROOM&&
    uniqueStart(n.spur,[45,64],true))out[BROKEN_SPUR_ROOM]=[45,64];
  if(!wheelAllows(s))return out;
  const shears=ashtWheelLinked(n.wheel,n.shears,'shears'),spur=ashtWheelLinked(n.wheel,n.spur,'spur');
  if(known(ASHT_WHEEL_ROOM)&&uniqueStart(n.wheel,L.start)&&
    (shears&&out[SHEARS_ROOM]||spur&&out[BROKEN_SPUR_ROOM]))out[ASHT_WHEEL_ROOM]=L.start;
  if(out[ASHT_WHEEL_ROOM]){
    if(!out[SHEARS_ROOM]&&known(SHEARS_ROOM)&&shears&&supported(n.shears,L.shearsSafe)&&
      uniqueStart(n.shears,SHEARS_LAYOUT.start))out[SHEARS_ROOM]=L.shearsSafe;
    if(!out[BROKEN_SPUR_ROOM]&&known(BROKEN_SPUR_ROOM)&&spur&&supported(n.spur,L.spurSafe))
      out[BROKEN_SPUR_ROOM]=L.spurSafe;
  }
  return out;
}
export function ashtWheelFallback(s:Archive,prior:Neighbor,n:WheelNeighbors,step:Neighbor,neighbors:SaltStepNeighbors):string{
  const a=ashtWheelCheckpoints(s,n);
  if(prior&&prior.id!==ASHT_WHEEL_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(a[SHEARS_ROOM])return SHEARS_ROOM;
  if(a[BROKEN_SPUR_ROOM])return BROKEN_SPUR_ROOM;
  return shearsCheckpointFallback(s,prior,n.satchel,step,neighbors);
}
