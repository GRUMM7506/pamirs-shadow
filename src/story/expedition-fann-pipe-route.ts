import {FANN_CHAIN_ROOM,FANN_CHAIN_LAYOUT} from '../world/fann-chain';
import {FANN_BUCKET_ROOM} from '../world/fann-bucket';
import {FANN_WAVES_ROOM,FANN_WAVES_LAYOUT} from '../world/fann-waves';
import {chainCheckpoint} from './expedition-fann-chain-route';
import {fannWavesLinked} from './expedition-fann-waves-route';
import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FANN_PIPE_ROOM,FANN_PIPE_GATE,FANN_PIPE_LAYOUT as L,isAuthoredFannPipe} from '../world/fann-pipe';
import {FANN_TOOLS_ROOM,FANN_TOOLS_LAYOUT,isAuthoredFannTools} from '../world/fann-tools';
import {FANN_SUMP_ROOM,FANN_SUMP_LAYOUT} from '../world/fann-sump';
import {FANN_BELLOWS_ROOM} from '../world/fann-bellows';
import {FANN_SIPHON_ROOM,siphonCheckpoint,isAuthoredFannSiphon} from '../world/fann-siphon';
import {sumpAllows,sumpCheckpoint} from './expedition-fann-sump-route';
import {toolsLinked,toolsCheckpoint} from './expedition-fann-tools-route';

type Progress=Pick<SaveData,'abilities'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'bosses'|'visited'>;
type Face=readonly[number,number,number];
export type PipeBranch='tools'|'siphon';
export const pipeAllows=sumpAllows;
export function pipePair(a:RoomDef,b:RoomDef):PipeBranch|undefined{
  const other=a.id===FANN_PIPE_ROOM?b.id:b.id===FANN_PIPE_ROOM?a.id:'';
  return other===FANN_TOOLS_ROOM?'tools':other===FANN_SIPHON_ROOM?'siphon':undefined;
}
function gate(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===FANN_PIPE_GATE;
}
function dryFace(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return room.rows[b+1]?.[x]==='#'&&room.rows[b+1]?.[x+inward]==='#'&&room.rows[t-1]?.[x]==='#'&&gate(room,x,t,1,b-t+1);
}
function wetFace(room:RoomDef,[l,r,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='~'||room.rows[y+inward]?.[x]!=='~')return false;
  return gate(room,l,y,r-l+1,1);
}
function intake(room:RoomDef):boolean{
  const [l,r,y]=L.intake,[,,deck]=L.intakeDeck;
  for(let x=l;x<=r;x++)if(room.rows[deck]?.[x]!=='='||room.rows[y-1]?.[x]!=='='||room.rows[y]?.[x]!=='.'||room.rows[y+1]?.[x]!=='~')return false;
  return gate(room,l,y,r-l+1,1);
}
function authoredSiphon(room:RoomDef):boolean{return isAuthoredFannSiphon(room)&&room.x===-23&&room.y===25;}
export function pipeLinked(pipe?:RoomDef,other?:RoomDef,branch?:PipeBranch):boolean{
  if(!pipe||!other||!isAuthoredFannPipe(pipe))return false;
  branch??=other.id===FANN_TOOLS_ROOM?'tools':other.id===FANN_SIPHON_ROOM?'siphon':undefined;
  if(branch==='tools'&&isAuthoredFannTools(other)){
    const a=L.tools,b=L.west;
    return other.x*CELL_W+a[0]+1===pipe.x*CELL_W+b[0]&&other.y*CELL_H+a[1]===pipe.y*CELL_H+b[1]&&
      a[2]-a[1]===b[2]-b[1]&&dryFace(other,a,-1)&&dryFace(pipe,b,1);
  }
  if(branch==='siphon'&&authoredSiphon(other)){
    const a=L.siphon,b=L.roof;
    return other.x*CELL_W+a[0]===pipe.x*CELL_W+b[0]&&other.y*CELL_H+a[2]+1===pipe.y*CELL_H+b[2]&&
      a[1]-a[0]===b[1]-b[0]&&wetFace(other,a,-1)&&wetFace(pipe,b,1)&&intake(other);
  }
  return false;
}
export function pipeCrossing(from:RoomDef,to:RoomDef,branch:PipeBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(pipePair(from,to)!==branch)return false;
  const leaving=from.id===FANN_PIPE_ROOM;
  if(!pipeLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='tools'){
    const [e,t,b]=leaving?L.west:L.tools;
    return dir===(leaving?'l':'r')&&y>=t&&y<=b&&(x===e||x===e+(leaving?-1:1));
  }
  const [l,r,e]=leaving?L.roof:L.siphon;
  return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(leaving?-1:1));
}
export function pipeGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number],neighbors?:{pipe?:RoomDef;tools?:RoomDef;siphon?:RoomDef}):boolean|undefined{
  if(!at||flag!==FANN_PIPE_GATE)return;
  const same=(x:number,y:number)=>at[0]===x&&at[1]===y;
  if(room.id===FANN_TOOLS_ROOM&&same(L.tools[0],L.tools[1]))return pipeAllows(s)&&pipeLinked(neighbors?.pipe,room,'tools');
  if(room.id===FANN_SIPHON_ROOM&&same(L.intake[0],L.intake[2]))return pipeAllows(s)&&pipeLinked(neighbors?.pipe,room,'siphon');
  if(room.id===FANN_SIPHON_ROOM&&same(L.siphon[0],L.siphon[2]))return pipeAllows(s)&&pipeLinked(neighbors?.pipe,room,'siphon');
  if(room.id===FANN_PIPE_ROOM&&same(L.west[0],L.west[1]))return pipeAllows(s)&&pipeLinked(room,neighbors?.tools,'tools');
  if(room.id===FANN_PIPE_ROOM&&same(L.roof[0],L.roof[2]))return pipeAllows(s)&&pipeLinked(room,neighbors?.siphon,'siphon');
  return undefined;
}
type MineLookup=(id:string)=>RoomDef|undefined;
function dryStart(room:RoomDef|undefined,[x,y]:readonly[number,number]):boolean{
  const starts=room?.ents?.filter(e=>e.type==='start')??[];
  return !!room&&starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y-1]?.[x]==='.'&&
    room.rows[y]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}
/** Only old lawful checkpoints seed the mine. New actual visited edges
 * extend from them in either direction; no mutually forged save loop. */
export function mineCheckpoints(s:Archive,lookup:MineLookup):Readonly<Record<string,boolean>>{
  const visited=Array.isArray(s.visited)?s.visited:[];
  const pipe=lookup(FANN_PIPE_ROOM),tools=lookup(FANN_TOOLS_ROOM),sump=lookup(FANN_SUMP_ROOM),bellows=lookup(FANN_BELLOWS_ROOM),siphon=lookup(FANN_SIPHON_ROOM);
  const chain=lookup(FANN_CHAIN_ROOM),bucket=lookup(FANN_BUCKET_ROOM),waves=lookup(FANN_WAVES_ROOM);
  const valid:Record<string,boolean>={};
  if(!pipeAllows(s)||!Array.isArray(s.bosses))return valid;
  if(sumpCheckpoint(s,sump,bellows)===FANN_SUMP_ROOM)valid[FANN_SUMP_ROOM]=true;
  if(toolsCheckpoint(s,tools,sump,bellows)===FANN_TOOLS_ROOM)valid[FANN_TOOLS_ROOM]=true;
  if(visited.includes(FANN_SIPHON_ROOM)&&siphon&&authoredSiphon(siphon)&&siphonCheckpoint(s)===FANN_SIPHON_ROOM)
    valid[FANN_SIPHON_ROOM]=true;
  if(chainCheckpoint(s,chain,bucket)===FANN_CHAIN_ROOM)valid[FANN_CHAIN_ROOM]=true;
  const edges=[
    [FANN_SUMP_ROOM,FANN_TOOLS_ROOM,toolsLinked(tools,sump)] as const,
    [FANN_TOOLS_ROOM,FANN_PIPE_ROOM,pipeLinked(pipe,tools,'tools')] as const,
    [FANN_PIPE_ROOM,FANN_SIPHON_ROOM,pipeLinked(pipe,siphon,'siphon')] as const,
    [FANN_CHAIN_ROOM,FANN_WAVES_ROOM,fannWavesLinked(waves,chain,'chain')] as const,
    [FANN_WAVES_ROOM,FANN_SUMP_ROOM,fannWavesLinked(waves,sump,'sump')] as const,
  ];
  const starts:Record<string,boolean>={
    [FANN_SUMP_ROOM]:dryStart(sump,FANN_SUMP_LAYOUT.start),
    [FANN_TOOLS_ROOM]:dryStart(tools,FANN_TOOLS_LAYOUT.start),
    [FANN_PIPE_ROOM]:dryStart(pipe,L.start),
    [FANN_CHAIN_ROOM]:dryStart(chain,FANN_CHAIN_LAYOUT.start),
    [FANN_WAVES_ROOM]:dryStart(waves,FANN_WAVES_LAYOUT.start),
  };
  for(let round=0;round<5;round++)for(const [a,b,linked] of edges)if(linked){
    if(valid[a]&&visited.includes(b)&&starts[b])valid[b]=true;
    if(valid[b]&&visited.includes(a)&&starts[a])valid[a]=true;
  }
  return valid;
}
export function mineCheckpoint(s:Archive,id:string,lookup:MineLookup,prior?:RoomDef):string{
  const valid=mineCheckpoints(s,lookup);
  if(valid[id])return id;
  const visited=Array.isArray(s.visited)?s.visited:[];
  if(prior&&![FANN_PIPE_ROOM,FANN_TOOLS_ROOM,FANN_SUMP_ROOM,FANN_CHAIN_ROOM,FANN_WAVES_ROOM].includes(prior.id)&&visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  // Preserve original Sump/Tools fallback when no new alternate rooted path.
  if(id===FANN_CHAIN_ROOM)return valid[FANN_WAVES_ROOM]?FANN_WAVES_ROOM:chainCheckpoint(s,lookup(FANN_CHAIN_ROOM),lookup(FANN_BUCKET_ROOM),prior);
  if(id===FANN_WAVES_ROOM)return valid[FANN_CHAIN_ROOM]?FANN_CHAIN_ROOM:valid[FANN_SUMP_ROOM]?FANN_SUMP_ROOM:chainCheckpoint(s,lookup(FANN_CHAIN_ROOM),lookup(FANN_BUCKET_ROOM),prior);
  if(id===FANN_SUMP_ROOM)return valid[FANN_TOOLS_ROOM]?FANN_TOOLS_ROOM:valid[FANN_WAVES_ROOM]?FANN_WAVES_ROOM:sumpCheckpoint(s,lookup(FANN_SUMP_ROOM),lookup(FANN_BELLOWS_ROOM),prior);
  if(id===FANN_TOOLS_ROOM)return valid[FANN_PIPE_ROOM]?FANN_PIPE_ROOM:toolsCheckpoint(s,lookup(FANN_TOOLS_ROOM),lookup(FANN_SUMP_ROOM),lookup(FANN_BELLOWS_ROOM),prior);
  if(valid[FANN_TOOLS_ROOM])return FANN_TOOLS_ROOM;
  if(valid[FANN_SIPHON_ROOM])return FANN_SIPHON_ROOM;
  return sumpCheckpoint(s,lookup(FANN_SUMP_ROOM),lookup(FANN_BELLOWS_ROOM),prior);
}
