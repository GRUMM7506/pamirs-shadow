import type {SaveData} from '../game/save';
import {ASHT_FOLD_LAYOUT,ASHT_FOLD_ROOM,isAuthoredAshtFold} from '../world/asht-fold-route';
import {ASHT_SALT_ROOM,ashtSaltCheckpoint,isAuthoredAshtSalt} from '../world/asht-salt-route';
import {WATERLINE_ROCK_ROOM,isAuthoredWaterlineRock,waterlineRockCheckpoint} from '../world/expedition-waterline-rock';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {WOOL_FOLD_GATE,WOOL_LAYOUT as W,WOOL_ROOM,WOOL_WEST_GATE as WOOL_WEST,isAuthoredWool} from '../world/wool-route';
import {ashtOrchardCheckpoint} from './expedition-asht-orchard-progress';

export const WOOL_FOLD_ENTERED='wool_fold_entered';
export type WoolBranch='rock'|'salt'|'fold';
type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'|'collected'>;
type Face=readonly [number,number,number];
type Stand=readonly [number,number];
export type WoolNeighbors=Readonly<Partial<Record<WoolBranch,RoomDef|undefined>>>;
const NEAR_VERTICAL:Stand=[69,10];
// A dry lip, off the open fall shaft and away from the duel trigger.
const FOLD_LIP:Stand=ASHT_FOLD_LAYOUT.woolCollar.start;

function positive(v:unknown):boolean{
  return v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
}
function foldWon(s:Pick<SaveData,'flags'|'bosses'>):boolean{
  return s.bosses.includes('khurshed')||positive(s.flags['boss:khurshed']);
}
const gateFor=(branch:WoolBranch)=>branch==='fold'?WOOL_FOLD_GATE:WOOL_WEST;

export function woolAllows(branch:WoolBranch,s:Progress):boolean{
  return positive(s.flags[gateFor(branch)]);
}

function lane(room:RoomDef,[x,top,bottom]:Face,inside:1|-1,flag:string):boolean{
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  if(room.rows[bottom+1]?.[x]!=='#'||room.rows[bottom+1]?.[x+inside]!=='#')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===top)??[];
  return gates.length===1&&gates[0]?.w===1&&gates[0]?.h===bottom-top+1&&gates[0]?.flag===flag;
}

function hatch(room:RoomDef,[left,right,y]:Face,inside:1|-1,flag:string):boolean{
  for(let x=left;x<=right;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===left&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===right-left+1&&gates[0]?.h===1&&gates[0]?.flag===flag;
}

export function woolLinked(wool:RoomDef|undefined,neighbor:RoomDef|undefined,branch:WoolBranch):boolean{
  if(!wool||!neighbor||!isAuthoredWool(wool))return false;
  if(branch==='rock'){
    const w=W.rock.wool,r=W.rock.rock;
    return isAuthoredWaterlineRock(neighbor)&&neighbor.x*CELL_W+r[0]+1===wool.x*CELL_W+w[0]&&
      neighbor.y*CELL_H+r[1]===wool.y*CELL_H+w[1]&&r[2]-r[1]===w[2]-w[1]&&
      lane(neighbor,r,-1,WOOL_WEST)&&lane(wool,w,1,WOOL_WEST);
  }
  const w=branch==='salt'?W.salt.wool:W.fold.wool;
  const o=branch==='salt'?W.salt.salt:W.fold.fold;
  const inward=branch==='salt'?-1:1;
  return (branch==='salt'?isAuthoredAshtSalt(neighbor):isAuthoredAshtFold(neighbor))&&
    wool.x*CELL_W+w[0]===neighbor.x*CELL_W+o[0]&&w[1]-w[0]===o[1]-o[0]&&
    wool.y*CELL_H+w[2]===neighbor.y*CELL_H+o[2]+inward&&
    hatch(wool,w,inward,gateFor(branch))&&hatch(neighbor,o,inward===1?-1:1,gateFor(branch));
}

export function woolPair(from:RoomDef,to:RoomDef):WoolBranch|undefined{
  const other=from.id===WOOL_ROOM?to.id:to.id===WOOL_ROOM?from.id:'';
  return other===WATERLINE_ROCK_ROOM?'rock':other===ASHT_SALT_ROOM?'salt':other===ASHT_FOLD_ROOM?'fold':undefined;
}

export function woolCrossing(from:RoomDef,to:RoomDef,branch:WoolBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const leaving=from.id===WOOL_ROOM;
  if(!woolLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='rock'){
    const [,a,b]=leaving?W.rock.wool:W.rock.rock;
    return dir===(leaving?'l':'r')&&y>=a&&y<=b;
  }
  const [a,b]=branch==='salt'?leaving?W.salt.wool:W.salt.salt:leaving?W.fold.wool:W.fold.fold;
  const side=branch==='salt'?(leaving?'d':'u'):(leaving?'u':'d');
  return dir===side&&x>=a&&x<=b;
}

/** Other design:west shutters retain their existing semantics. */
export function woolGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly [number,number]):boolean|undefined{
  if(!at)return;
  const same=(x:number,y:number)=>at[0]===x&&at[1]===y;
  if(flag===WOOL_WEST){
    if(isAuthoredWool(room)&&same(W.rock.wool[0],W.rock.wool[1]))
      return woolAllows('rock',s)&&lane(room,W.rock.wool,1,flag);
    if(isAuthoredWaterlineRock(room)&&same(W.rock.rock[0],W.rock.rock[1]))
      return woolAllows('rock',s)&&lane(room,W.rock.rock,-1,flag);
    if(isAuthoredWool(room)&&same(W.salt.wool[0],W.salt.wool[2]))
      return woolAllows('salt',s)&&hatch(room,W.salt.wool,-1,flag);
    if(isAuthoredAshtSalt(room)&&same(W.salt.salt[0],W.salt.salt[2]))
      return woolAllows('salt',s)&&hatch(room,W.salt.salt,1,flag);
  }
  if(flag===WOOL_FOLD_GATE){
    if(isAuthoredWool(room)&&same(W.fold.wool[0],W.fold.wool[2]))
      return woolAllows('fold',s)&&hatch(room,W.fold.wool,1,flag);
    if(isAuthoredAshtFold(room)&&same(W.fold.fold[0],W.fold.fold[2]))
      return woolAllows('fold',s)&&hatch(room,W.fold.fold,-1,flag);
  }
  return undefined;
}

function stand(room:RoomDef,[x,y]:Stand):boolean{
  return room.rows[y-1]?.[x]==='.'&&room.rows[y]?.[x]==='.'&&
    (room.rows[y+1]?.[x]==='#'||room.rows[y+1]?.[x]==='=');
}

export function woolCheckpoint(s:Archive,wool:RoomDef|undefined,neighbors:WoolNeighbors):Stand|undefined{
  if(!wool||!s.visited.includes(WOOL_ROOM)||!isAuthoredWool(wool))return;
  const starts=wool.ents?.filter(e=>e.type==='start')??[];
  if(starts.length!==1||starts[0]?.x!==W.start[0]||starts[0]?.y!==W.start[1])return;
  if(woolAllows('rock',s)&&woolLinked(wool,neighbors.rock,'rock')&&stand(wool,W.start))return W.start;
  if((['salt','fold'] as const).some(b=>woolAllows(b,s)&&woolLinked(wool,neighbors[b],b))&&stand(wool,NEAR_VERTICAL))
    return NEAR_VERTICAL;
  return undefined;
}

export function woolCheckpointFallback(s:Archive,prior?:RoomDef):string{
  if(prior&&prior.id!==WOOL_ROOM&&prior.id!==ASHT_FOLD_ROOM&&s.visited.includes(prior.id)&&
    prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(s.visited.includes(WATERLINE_ROCK_ROOM)&&woolAllows('rock',s)&&waterlineRockCheckpoint(s)===WATERLINE_ROCK_ROOM)
    return WATERLINE_ROCK_ROOM;
  if(ashtSaltCheckpoint(s)===ASHT_SALT_ROOM)return ASHT_SALT_ROOM;
  const orchard=ashtOrchardCheckpoint(s);
  return s.visited.includes(orchard)?orchard:'c_roof';
}

export function woolFoldResume(s:Archive,wool?:RoomDef,fold?:RoomDef):Stand|undefined{
  if(!fold||s.flags[WOOL_FOLD_ENTERED]!==1||foldWon(s)||!s.visited.includes(WOOL_ROOM)||
    !s.visited.includes(ASHT_FOLD_ROOM)||!woolAllows('fold',s)||!woolLinked(wool,fold,'fold')||!stand(fold,FOLD_LIP))return;
  return FOLD_LIP;
}

export function woolFoldNeedsRecovery(s:Archive,wool?:RoomDef,fold?:RoomDef):boolean{
  return s.flags[WOOL_FOLD_ENTERED]===1&&!foldWon(s)&&!woolFoldResume(s,wool,fold);
}

export function woolFoldArchiveFallback(s:Archive,wool:RoomDef|undefined,neighbors:WoolNeighbors,prior?:RoomDef):string{
  return woolCheckpoint(s,wool,neighbors)?WOOL_ROOM:woolCheckpointFallback(s,prior);
}
