import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {CHALK_ROOM,isAuthoredChalk} from '../world/chalk-route';
import {UNDER_STAGE_ROOM,isAuthoredUnderStage} from '../world/under-stage-route';
import {RETAKE_ROOM,RETAKE_LAYOUT as L,RETAKE_CHALK_GATE as doubleGate,RETAKE_STAGE_GATE as stageGate,RETAKE_STAGE_NEED,isAuthoredRetake} from '../world/retake-route';
import {chalkAllows,chalkCheckpoint,chalkCheckpointFallback} from './expedition-chalk-route';
import {underStageWon} from './expedition-under-stage';
import {underStageCheckpoint} from './expedition-under-stage-progress';

type Progress=Pick<SaveData,'abilities'|'flags'|'bosses'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'bosses'|'visited'|'collected'>;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
export type RetakeBranch='chalk'|'stage';
export function retakeAllows(branch:RetakeBranch,s:Progress):boolean{
  return branch==='chalk'?chalkAllows(s):underStageWon({...s,bosses:Array.isArray(s.bosses)?s.bosses:[]});
}
export function retakePair(a:RoomDef,b:RoomDef):RetakeBranch|undefined{
  const other=a.id===RETAKE_ROOM?b.id:b.id===RETAKE_ROOM?a.id:undefined;
  return other===CHALK_ROOM?'chalk':other===UNDER_STAGE_ROOM?'stage':undefined;
}
function gate(room:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===flag&&(flag!==stageGate||gates[0]?.need===RETAKE_STAGE_NEED);
}
function lane(room:RoomDef,[x,t,b]:Face,inside:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  return room.rows[b+1]?.[x]==='#'&&room.rows[b+1]?.[x+inside]==='#'&&gate(room,x,t,1,b-t+1,doubleGate);
}
function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  return gate(room,l,y,r-l+1,1,stageGate);
}
function curtain(room:RoomDef):boolean{
  const [x,t,b]=L.curtain;
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x-1]!=='.'||room.rows[y]?.[x+1]!=='.')return false;
  return room.rows[t-1]?.[x]==='#'&&room.rows[b+1]?.[x]==='#'&&gate(room,x,t,1,b-t+1,stageGate);
}
export function retakeLinked(retake:RoomDef|undefined,other:RoomDef|undefined,branch:RetakeBranch):boolean{
  if(!retake||!other||!retake.secret||!other.secret||!isAuthoredRetake(retake))return false;
  if(branch==='chalk'){
    if(!isAuthoredChalk(other))return false;
    const c=L.chalk,r=L.west;
    return other.x*CELL_W+c[0]+1===retake.x*CELL_W+r[0]&&other.y*CELL_H+c[1]===retake.y*CELL_H+r[1]&&
      c[2]-c[1]===r[2]-r[1]&&lane(other,c,-1)&&lane(retake,r,1);
  }
  if(!isAuthoredUnderStage(other))return false;
  const s=L.stage,r=L.roof;
  return other.x*CELL_W+s[0]===retake.x*CELL_W+r[0]&&other.y*CELL_H+s[2]+1===retake.y*CELL_H+r[2]&&
    s[1]-s[0]===r[1]-r[0]&&hatch(other,s,-1)&&hatch(retake,r,1)&&curtain(other);
}
export function retakeCrossing(from:RoomDef,to:RoomDef,branch:RetakeBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(retakePair(from,to)!==branch)return false;
  const leaving=from.id===RETAKE_ROOM;
  if(!retakeLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='chalk'){
    const [edge,t,b]=leaving?L.west:L.chalk;
    return dir===(leaving?'l':'r')&&(x===edge||x===edge+(leaving?-1:1))&&y>=t&&y<=b;
  }
  const [l,r,e]=leaving?L.roof:L.stage;
  return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(leaving?-1:1));
}
export function retakeGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at)return;
  const side=([x,t]:Face)=>at[0]===x&&at[1]===t;
  const vertical=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(flag===doubleGate){
    if(isAuthoredChalk(room)&&side(L.chalk))return !!room.secret&&retakeAllows('chalk',s)&&lane(room,L.chalk,-1);
    if(isAuthoredRetake(room)&&side(L.west))return !!room.secret&&retakeAllows('chalk',s)&&lane(room,L.west,1);
  }
  if(flag===stageGate){
    if(isAuthoredUnderStage(room)&&side(L.curtain))return !!room.secret&&retakeAllows('stage',s)&&curtain(room);
    if(isAuthoredUnderStage(room)&&vertical(L.stage))return !!room.secret&&retakeAllows('stage',s)&&hatch(room,L.stage,-1)&&curtain(room);
    if(isAuthoredRetake(room)&&vertical(L.roof))return !!room.secret&&retakeAllows('stage',s)&&hatch(room,L.roof,1);
  }
  return undefined;
}
type Neighbors={chalk?:RoomDef;stage?:RoomDef;hall?:RoomDef;frame?:RoomDef;drop?:RoomDef;roots?:RoomDef};
function stageAnchor(s:Archive,r:RoomDef|undefined,n:Neighbors):boolean{
  return retakeAllows('stage',s)&&retakeLinked(r,n.stage,'stage')&&
    underStageCheckpoint(s,n.stage,n.hall,n.drop,n.roots)===UNDER_STAGE_ROOM;
}
function chalkAnchor(s:Archive,r:RoomDef|undefined,n:Neighbors):boolean{
  return retakeAllows('chalk',s)&&retakeLinked(r,n.chalk,'chalk')&&
    !!chalkCheckpoint(s,n.hall,n.frame,n.chalk,n.drop,n.roots);
}
export function retakeCheckpoint(s:Archive,r:RoomDef|undefined,n:Neighbors):Stand|undefined{
  if(!r||!s.visited.includes(RETAKE_ROOM)||(!chalkAnchor(s,r,n)&&!stageAnchor(s,r,n)))return;
  const [x,y]=L.start,starts=r.ents?.filter(e=>e.type==='start')??[];
  if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#')return L.start;
  return undefined;
}
export function retakeCheckpointFallback(s:Archive,prior:RoomDef|undefined,r:RoomDef|undefined,n:Neighbors):string{
  // Never turn a room visit into a new samovar. The former real rest point
  // remains authoritative; otherwise use a legitimate independent approach.
  if(prior?.id!==RETAKE_ROOM&&prior&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))
    return chalkCheckpointFallback(s,prior,n.hall,n.frame,n.drop,n.roots);
  if(stageAnchor(s,r,n))return UNDER_STAGE_ROOM;
  if(chalkAnchor(s,r,n))return CHALK_ROOM;
  return chalkCheckpointFallback(s,undefined,n.hall,n.frame,n.drop,n.roots);
}
