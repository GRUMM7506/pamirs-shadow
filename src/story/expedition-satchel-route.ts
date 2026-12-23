import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SATCHEL_GATE,SATCHEL_LAYOUT as S,SATCHEL_ROOM,isAuthoredSatchel} from '../world/satchel-route';
import {STEP_ROOM,isAuthoredSaltStep} from '../world/salt-step-route';
import {saltStepAllows,saltStepCheckpoint,saltStepCheckpointFallback,type SaltStepNeighbors} from './expedition-salt-step-route';

type Progress=Pick<SaveData,'abilities'|'flags'>;
type Archive=Parameters<typeof saltStepCheckpoint>[0];
type Face=readonly [number,number,number];
type Stand=readonly [number,number];

export function satchelAllows(s:Progress):boolean{return saltStepAllows('rock',s);}

function lane(room:RoomDef,[x,top,bottom]:Face,inside:1|-1):boolean{
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  if(room.rows[bottom+1]?.[x]!=='#'||room.rows[bottom+1]?.[x+inside]!=='#')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===top)??[];
  return gates.length===1&&gates[0]?.w===1&&gates[0]?.h===bottom-top+1&&gates[0]?.flag===SATCHEL_GATE;
}

export function satchelLinked(step:RoomDef|undefined,satchel:RoomDef|undefined):boolean{
  if(!step||!satchel||!isAuthoredSaltStep(step)||!isAuthoredSatchel(satchel))return false;
  const s=S.step,n=S.satchel;
  return satchel.x*CELL_W+n[0]+1===step.x*CELL_W+s[0]&&
    satchel.y*CELL_H+n[1]===step.y*CELL_H+s[1]&&n[2]-n[1]===s[2]-s[1]&&
    lane(step,s,1)&&lane(satchel,n,-1);
}

export function satchelPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===STEP_ROOM&&to.id===SATCHEL_ROOM||from.id===SATCHEL_ROOM&&to.id===STEP_ROOM;
}

export function satchelCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const leaving=from.id===SATCHEL_ROOM;
  if(!satchelLinked(leaving?to:from,leaving?from:to))return false;
  const [edge,top,bottom]=leaving?S.satchel:S.step;
  // The two doors border empty footprint cells. The live centre is in
  // the first tile of the borrowed collar when Play reports the crossing.
  const collar=edge+(leaving?1:-1);
  return dir===(leaving?'r':'l')&&(x===edge||x===collar)&&y>=top&&y<=bottom;
}

export function satchelGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly [number,number]):boolean|undefined{
  if(flag!==SATCHEL_GATE||!at)return;
  const isStep=isAuthoredSaltStep(room),isBag=isAuthoredSatchel(room);
  if(!isStep&&!isBag)return;
  const face=isStep?S.step:S.satchel;
  if(at[0]!==face[0]||at[1]!==face[1])return;
  return satchelAllows(s)&&lane(room,face,isStep?1:-1);
}

export function satchelCheckpoint(s:Archive,step:RoomDef|undefined,satchel:RoomDef|undefined):Stand|undefined{
  if(!satchel||!s.visited.includes(SATCHEL_ROOM)||!satchelAllows(s)||!satchelLinked(step,satchel))return;
  const [x,y]=S.start,starts=satchel.ents?.filter(e=>e.type==='start')??[];
  if(starts.length!==1||starts[0]?.x!==x||starts[0]?.y!==y)return;
  if(satchel.rows[y-1]?.[x]==='.'&&satchel.rows[y]?.[x]==='.'&&satchel.rows[y+1]?.[x]==='#')return S.start;
  return undefined;
}

export function satchelCheckpointFallback(s:Archive,prior?:RoomDef,step?:RoomDef,neighbors:SaltStepNeighbors={}):string{
  if(prior&&prior.id!==SATCHEL_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(saltStepCheckpoint(s,step,neighbors))return STEP_ROOM;
  return saltStepCheckpointFallback(s,prior);
}
