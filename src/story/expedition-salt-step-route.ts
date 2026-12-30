import type {SaveData} from '../game/save';
import {BROKEN_SPUR_ROOM,brokenSpurCheckpoint,isAuthoredBrokenSpur} from '../world/expedition-broken-spur';
import {WATERLINE_ROCK_ROOM,isAuthoredWaterlineRock,waterlineRockCheckpoint} from '../world/expedition-waterline-rock';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {STEP_LAYOUT as S,STEP_ROCK_GATE,STEP_ROOM,STEP_SPUR_GATE,isAuthoredSaltStep} from '../world/salt-step-route';

export type SaltStepBranch='rock'|'spur';
type Progress=Pick<SaveData,'abilities'|'flags'>;
type Archive=Parameters<typeof waterlineRockCheckpoint>[0]&Pick<SaveData,'abilities'|'visited'>;
type Face=readonly [number,number,number];
type Stand=readonly [number,number];
export type SaltStepNeighbors=Readonly<Partial<Record<SaltStepBranch,RoomDef|undefined>>>;

function positive(v:unknown):boolean{return v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;}

export function saltStepAllows(branch:SaltStepBranch,s:Progress):boolean{
  return positive(s.flags[STEP_SPUR_GATE])&&
    (branch==='spur'||Array.isArray(s.abilities)&&s.abilities.includes('wall'));
}

function gate(room:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const found=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return found.length===1&&found[0]?.w===w&&found[0]?.h===h&&found[0]?.flag===flag;
}

function lane(room:RoomDef,[x,top,bottom]:Face,inside:1|-1):boolean{
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  if(room.rows[bottom+1]?.[x]!=='#'||room.rows[bottom+1]?.[x+inside]!=='#')return false;
  return gate(room,x,top,1,bottom-top+1,STEP_SPUR_GATE);
}

function hatch(room:RoomDef,[left,right,y]:Face,inside:1|-1):boolean{
  for(let x=left;x<=right;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  return gate(room,left,y,right-left+1,1,STEP_ROCK_GATE);
}

export function saltStepLinked(step:RoomDef|undefined,neighbor:RoomDef|undefined,branch:SaltStepBranch):boolean{
  if(!step||!neighbor||!isAuthoredSaltStep(step))return false;
  if(branch==='spur'){
    const s=S.spur.step,n=S.spur.spur;
    return isAuthoredBrokenSpur(neighbor)&&step.x*CELL_W+s[0]+1===neighbor.x*CELL_W+n[0]&&
      step.y*CELL_H+s[1]===neighbor.y*CELL_H+n[1]&&s[2]-s[1]===n[2]-n[1]&&
      lane(step,s,-1)&&lane(neighbor,n,1);
  }
  const s=S.rock.step,n=S.rock.rock;
  return isAuthoredWaterlineRock(neighbor)&&step.x*CELL_W+s[0]===neighbor.x*CELL_W+n[0]&&
    step.y*CELL_H+s[2]+1===neighbor.y*CELL_H+n[2]&&s[1]-s[0]===n[1]-n[0]&&
    hatch(step,s,-1)&&hatch(neighbor,n,1);
}

export function saltStepPair(from:RoomDef,to:RoomDef):SaltStepBranch|undefined{
  const other=from.id===STEP_ROOM?to.id:to.id===STEP_ROOM?from.id:'';
  return other===WATERLINE_ROCK_ROOM?'rock':other===BROKEN_SPUR_ROOM?'spur':undefined;
}

export function saltStepCrossing(from:RoomDef,to:RoomDef,branch:SaltStepBranch,
  dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const leaving=from.id===STEP_ROOM;
  if(!saltStepLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='spur'){
    const [,top,bottom]=leaving?S.spur.step:S.spur.spur;
    return dir===(leaving?'r':'l')&&y>=top&&y<=bottom;
  }
  const [left,right]=leaving?S.rock.step:S.rock.rock;
  return dir===(leaving?'d':'u')&&x>=left&&x<=right;
}

/** The old West shutters around Spur and Rock keep their own behaviour. */
export function saltStepGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly [number,number]):boolean|undefined{
  if(!at)return;
  const same=(x:number,y:number)=>at[0]===x&&at[1]===y;
  if(flag===STEP_SPUR_GATE){
    if(isAuthoredSaltStep(room)&&same(S.spur.step[0],S.spur.step[1]))return saltStepAllows('spur',s)&&lane(room,S.spur.step,-1);
    if(isAuthoredBrokenSpur(room)&&same(S.spur.spur[0],S.spur.spur[1]))return saltStepAllows('spur',s)&&lane(room,S.spur.spur,1);
  }
  if(flag===STEP_ROCK_GATE){
    if(isAuthoredSaltStep(room)&&same(S.rock.step[0],S.rock.step[2]))return saltStepAllows('rock',s)&&hatch(room,S.rock.step,-1);
    if(isAuthoredWaterlineRock(room)&&same(S.rock.rock[0],S.rock.rock[2]))return saltStepAllows('rock',s)&&hatch(room,S.rock.rock,1);
  }
  return undefined;
}

function stand(step:RoomDef,[x,y]:Stand):boolean{
  return step.rows[y-1]?.[x]==='.'&&step.rows[y]?.[x]==='.'&&step.rows[y+1]?.[x]==='#';
}

export function saltStepCheckpoint(s:Archive,step:RoomDef|undefined,neighbors:SaltStepNeighbors):Stand|undefined{
  if(!step||!s.visited.includes(STEP_ROOM)||!isAuthoredSaltStep(step))return;
  const starts=step.ents?.filter(e=>e.type==='start')??[];
  if(starts.length!==1||starts[0]?.x!==S.start[0]||starts[0]?.y!==S.start[1])return;
  if(saltStepAllows('spur',s)&&saltStepLinked(step,neighbors.spur,'spur')&&stand(step,S.start))return S.start;
  if(saltStepAllows('rock',s)&&saltStepLinked(step,neighbors.rock,'rock')&&stand(step,S.rockStart))return S.rockStart;
  return undefined;
}

export function saltStepCheckpointFallback(s:Archive,prior?:RoomDef):string{
  if(prior&&prior.id!==STEP_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(s.visited.includes(BROKEN_SPUR_ROOM)&&brokenSpurCheckpoint(s)===BROKEN_SPUR_ROOM)return BROKEN_SPUR_ROOM;
  const older=waterlineRockCheckpoint(s);
  return s.visited.includes(older)?older:'c_roof';
}
