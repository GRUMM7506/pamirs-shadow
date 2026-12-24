import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FRAME_ROOM,FRAME_LAYOUT} from '../world/frame-route';
import {CHALK_ROOM,CHALK_LAYOUT,isAuthoredChalk} from '../world/chalk-route';
import {RETAKE_ROOM,RETAKE_LAYOUT} from '../world/retake-route';
import {UNDER_WAVES_ROOM,UNDER_WAVES_LAYOUT,isAuthoredUnderWaves} from '../world/under-waves-route';
import {UNDER_CUT_ROOM,UNDER_CUT_GATE,UNDER_CUT_LAYOUT as L,isAuthoredUnderCut} from '../world/under-cut-route';
import {UNDER_LAMP_ROOM,UNDER_LAMP_LAYOUT} from '../world/under-lamp-route';
import {underLampLinked} from './expedition-under-lamp-route';
import {frameCheckpoint} from './expedition-frame-route';
import {chalkAllows,chalkCheckpoint,chalkLinked,chalkCheckpointFallback} from './expedition-chalk-route';
import {retakeCheckpoint,retakeLinked} from './expedition-retake-route';
import {underWavesLinked,underWavesCheckpoint,underWavesCheckpointFallback} from './expedition-under-waves-route';

type Progress=Pick<SaveData,'abilities'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'visited'|'collected'|'bosses'>;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
export type CutBranch='waves'|'chalk';
export type BackstageNeighbors={lamp?:RoomDef;cut?:RoomDef;waves?:RoomDef;retake?:RoomDef;chalk?:RoomDef;stage?:RoomDef;hall?:RoomDef;frame?:RoomDef;drop?:RoomDef;roots?:RoomDef};
type BackstageId=typeof FRAME_ROOM|typeof CHALK_ROOM|typeof RETAKE_ROOM|typeof UNDER_WAVES_ROOM|typeof UNDER_CUT_ROOM|typeof UNDER_LAMP_ROOM;
type Stands=Partial<Record<BackstageId,Stand>>;

export function underCutAllows(s:Progress):boolean{return chalkAllows(s);}
export function underCutPair(a:RoomDef,b:RoomDef):CutBranch|undefined{
  const other=a.id===UNDER_CUT_ROOM?b.id:b.id===UNDER_CUT_ROOM?a.id:undefined;
  return other===UNDER_WAVES_ROOM?'waves':other===CHALK_ROOM?'chalk':undefined;
}
function gate(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===UNDER_CUT_GATE;
}
function lane(room:RoomDef,[x,t,b]:Face,inside:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  return room.rows[b+1]?.[x]==='#'&&room.rows[b+1]?.[x+inside]==='#'&&gate(room,x,t,1,b-t+1);
}
function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  // Chalk's genuine old safety catch stays one-way at f32; a deliberate
  // Down+Jump crosses it into the independently gated lower aperture.
  const lip=inside===-1?'=':'.';
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!==lip)return false;
  return gate(room,l,y,r-l+1,1);
}
export function underCutLinked(cut?:RoomDef,other?:RoomDef,branch?:CutBranch):boolean{
  if(!cut||!other||!cut.secret||!other.secret||!isAuthoredUnderCut(cut))return false;
  if(branch==='waves'){
    if(!isAuthoredUnderWaves(other))return false;
    const w=L.waves,c=L.east;
    return cut.x*CELL_W+c[0]+1===other.x*CELL_W+w[0]&&cut.y*CELL_H+c[1]===other.y*CELL_H+w[1]&&
      c[2]-c[1]===w[2]-w[1]&&lane(cut,c,-1)&&lane(other,w,1);
  }
  if(branch==='chalk'){
    if(!isAuthoredChalk(other))return false;
    const h=L.chalk,c=L.roof;
    return other.x*CELL_W+h[0]===cut.x*CELL_W+c[0]&&other.y*CELL_H+h[2]+1===cut.y*CELL_H+c[2]&&
      h[1]-h[0]===c[1]-c[0]&&hatch(other,h,-1)&&hatch(cut,c,1);
  }
  return false;
}
export function underCutCrossing(from:RoomDef,to:RoomDef,branch:CutBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(underCutPair(from,to)!==branch)return false;
  const leaving=from.id===UNDER_CUT_ROOM;
  if(!underCutLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='waves'){
    const [edge,t,b]=leaving?L.east:L.waves;
    return dir===(leaving?'r':'l')&&(x===edge||x===edge+(leaving?1:-1))&&y>=t&&y<=b;
  }
  const [l,r,e]=leaving?L.roof:L.chalk;
  return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(leaving?-1:1));
}
export function underCutGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==UNDER_CUT_GATE)return;
  const side=([x,t]:Face)=>at[0]===x&&at[1]===t;
  const vertical=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(isAuthoredUnderWaves(room)&&side(L.waves))return !!room.secret&&underCutAllows(s)&&lane(room,L.waves,1);
  if(isAuthoredUnderCut(room)&&side(L.east))return !!room.secret&&underCutAllows(s)&&lane(room,L.east,-1);
  if(isAuthoredChalk(room)&&vertical(L.chalk))return !!room.secret&&underCutAllows(s)&&hatch(room,L.chalk,-1);
  if(isAuthoredUnderCut(room)&&vertical(L.roof))return !!room.secret&&underCutAllows(s)&&hatch(room,L.roof,1);
  return undefined;
}
function dryStand(s:Archive,room:RoomDef|undefined,start:Stand):Stand|undefined{
  if(!room||!room.secret||!Array.isArray(s.visited)||!s.visited.includes(room.id))return;
  const [x,y]=start,starts=room.ents?.filter(e=>e.type==='start')??[];
  if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y-1]?.[x]==='.'&&
    room.rows[y]?.[x]==='.'&&room.rows[y+1]?.[x]==='#')return start;
  return undefined;
}
/**
 * Two independent, previously legal anchors. Expand through only physically
 * reciprocal, authorized links and actually visited rooms with real dry starts.
 * The new loop must not itself manufacture an anchor from a forged address;
 * this also admits Chalk/Frame after a genuine historical Stage approach.
 */
export function backstageCheckpoints(s:Archive,n:BackstageNeighbors):Stands{
  if(!Array.isArray(s.visited)||!Array.isArray(s.collected))return {};
  const retakeN={chalk:n.chalk,stage:n.stage,hall:n.hall,frame:n.frame,drop:n.drop,roots:n.roots};
  const wavesN={retake:n.retake,...retakeN};
  const known:Stands={
    [FRAME_ROOM]:frameCheckpoint(s,n.hall,n.frame,n.drop,n.roots),
    [CHALK_ROOM]:chalkCheckpoint(s,n.hall,n.frame,n.chalk,n.drop,n.roots),
    [RETAKE_ROOM]:retakeCheckpoint(s,n.retake,retakeN),
    [UNDER_WAVES_ROOM]:underWavesCheckpoint(s,n.waves,wavesN),
  };
  if(!underCutAllows(s))return known;
  const candidates:Stands={
    [FRAME_ROOM]:dryStand(s,n.frame,FRAME_LAYOUT.start),
    [CHALK_ROOM]:dryStand(s,n.chalk,CHALK_LAYOUT.start),
    [RETAKE_ROOM]:dryStand(s,n.retake,RETAKE_LAYOUT.start),
    [UNDER_WAVES_ROOM]:dryStand(s,n.waves,UNDER_WAVES_LAYOUT.start),
    [UNDER_CUT_ROOM]:dryStand(s,n.cut,L.start),
    [UNDER_LAMP_ROOM]:dryStand(s,n.lamp,UNDER_LAMP_LAYOUT.start),
  };
  const edges:readonly [BackstageId,BackstageId,boolean][]=[
    [FRAME_ROOM,CHALK_ROOM,chalkLinked(n.frame,n.chalk)],
    [CHALK_ROOM,RETAKE_ROOM,retakeLinked(n.retake,n.chalk,'chalk')],
    [RETAKE_ROOM,UNDER_WAVES_ROOM,underWavesLinked(n.retake,n.waves)],
    [UNDER_WAVES_ROOM,UNDER_CUT_ROOM,underCutLinked(n.cut,n.waves,'waves')],
    [CHALK_ROOM,UNDER_CUT_ROOM,underCutLinked(n.cut,n.chalk,'chalk')],
    [UNDER_CUT_ROOM,UNDER_LAMP_ROOM,underLampLinked(n.lamp,n.cut,'cut')],
    [FRAME_ROOM,UNDER_LAMP_ROOM,underLampLinked(n.lamp,n.frame,'frame')],
  ];
  // Fixed point on six vertices, no checkpoint recursion across the ring.
  for(let i=0;i<6;i++){
    let changed=false;
    for(const [a,b,linked] of edges){
      if(!linked)continue;
      if(known[a]&&!known[b]&&candidates[b]){known[b]=candidates[b];changed=true;}
      if(known[b]&&!known[a]&&candidates[a]){known[a]=candidates[a];changed=true;}
    }
    if(!changed)break;
  }
  return known;
}
export function underCutCheckpointFallback(s:Archive,prior:RoomDef|undefined,n:BackstageNeighbors,known=backstageCheckpoints(s,n)):string{
  const fromChalk=()=>chalkCheckpointFallback(s,undefined,n.hall,n.frame,n.drop,n.roots);
  if(prior&&prior.id!==UNDER_CUT_ROOM&&Array.isArray(s.visited)&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))
    return chalkCheckpointFallback(s,prior,n.hall,n.frame,n.drop,n.roots);
  if(prior?.id===UNDER_LAMP_ROOM&&known[UNDER_LAMP_ROOM])return UNDER_LAMP_ROOM;
  if(prior?.id===CHALK_ROOM&&known[CHALK_ROOM])return CHALK_ROOM;
  if(prior?.id===UNDER_WAVES_ROOM&&known[UNDER_WAVES_ROOM])return UNDER_WAVES_ROOM;
  if(known[CHALK_ROOM])return CHALK_ROOM;
  if(known[UNDER_LAMP_ROOM])return UNDER_LAMP_ROOM;
  if(known[UNDER_WAVES_ROOM])return UNDER_WAVES_ROOM;
  if(known[RETAKE_ROOM])return RETAKE_ROOM;
  if(known[FRAME_ROOM])return FRAME_ROOM;
  return s.visited?.includes(UNDER_WAVES_ROOM)?underWavesCheckpointFallback(s,undefined,n):fromChalk();
}

export function underLampCheckpointFallback(s:Archive,prior:RoomDef|undefined,n:BackstageNeighbors,known=backstageCheckpoints(s,n)):string{
  if(prior&&prior.id!==UNDER_LAMP_ROOM&&Array.isArray(s.visited)&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))
    return chalkCheckpointFallback(s,prior,n.hall,n.frame,n.drop,n.roots);
  if(prior?.id===FRAME_ROOM&&known[FRAME_ROOM])return FRAME_ROOM;
  if(prior?.id===UNDER_CUT_ROOM&&known[UNDER_CUT_ROOM])return UNDER_CUT_ROOM;
  if(known[FRAME_ROOM])return FRAME_ROOM;
  if(known[UNDER_CUT_ROOM])return UNDER_CUT_ROOM;
  return underCutCheckpointFallback(s,prior,n,known);
}
