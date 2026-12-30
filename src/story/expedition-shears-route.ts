import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SATCHEL_ROOM,isAuthoredSatchel} from '../world/satchel-route';
import {SHEARS_ROOM,SHEARS_GATE,SHEARS_LAYOUT as L,isAuthoredShears} from '../world/shears-route';
import {satchelAllows,satchelCheckpoint,satchelCheckpointFallback} from './expedition-satchel-route';
import type {SaltStepNeighbors} from './expedition-salt-step-route';

type Progress=Pick<SaveData,'abilities'|'flags'>;
type Archive=Parameters<typeof satchelCheckpoint>[0];
type Face=readonly [number,number,number];
export function shearsAllows(s:Progress):boolean{return satchelAllows(s);}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!=='.')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===SHEARS_GATE;
}
export function shearsLinked(satchel?:RoomDef,shears?:RoomDef):boolean{
  if(!satchel||!shears||!isAuthoredSatchel(satchel)||!isAuthoredShears(shears))return false;
  const s=L.satchel,n=L.shears;
  return satchel.x*CELL_W+s[0]===shears.x*CELL_W+n[0]&&
    satchel.y*CELL_H+s[2]===shears.y*CELL_H+n[2]+1&&s[1]-s[0]===n[1]-n[0]&&
    hatch(satchel,s,1)&&hatch(shears,n,-1);
}
export function shearsPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===SHEARS_ROOM&&to.id===SATCHEL_ROOM||from.id===SATCHEL_ROOM&&to.id===SHEARS_ROOM;
}
export function shearsCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const leaving=from.id===SHEARS_ROOM;
  if(!shearsLinked(leaving?to:from,leaving?from:to))return false;
  const [l,r,edge]=leaving?L.shears:L.satchel;
  return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
}
export function shearsGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(flag!==SHEARS_GATE||!at)return;
  const sh=isAuthoredShears(room),sa=isAuthoredSatchel(room);
  if(!sh&&!sa)return;
  const face=sh?L.shears:L.satchel;
  if(at[0]!==face[0]||at[1]!==face[2])return;
  return shearsAllows(s)&&hatch(room,face,sh?-1:1);
}
export function shearsCheckpoint(s:Archive,satchel?:RoomDef,shears?:RoomDef):readonly[number,number]|undefined{
  if(!shears||!s.visited.includes(SHEARS_ROOM)||!shearsAllows(s)||!shearsLinked(satchel,shears))return;
  const [x,y]=L.start,starts=shears.ents?.filter(e=>e.type==='start')??[];
  if(starts.length!==1||starts[0]?.x!==x||starts[0]?.y!==y)return;
  if(shears.rows[y-1]?.[x]==='.'&&shears.rows[y]?.[x]==='.'&&shears.rows[y+1]?.[x]==='#')return L.start;
  return undefined;
}
export function shearsCheckpointFallback(s:Archive,prior?:RoomDef,satchel?:RoomDef,step?:RoomDef,neighbors:SaltStepNeighbors={}):string{
  if(prior&&prior.id!==SHEARS_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(satchelCheckpoint(s,step,satchel))return SATCHEL_ROOM;
  return satchelCheckpointFallback(s,prior,step,neighbors);
}
