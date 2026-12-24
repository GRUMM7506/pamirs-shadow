import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FRAME_ROOM,isAuthoredFrame} from '../world/frame-route';
import {CHALK_ROOM,CHALK_GATE,CHALK_LAYOUT as L,isAuthoredChalk} from '../world/chalk-route';
import {frameAllows,frameCheckpoint,frameCheckpointFallback} from './expedition-frame-route';

type Progress=Pick<SaveData,'abilities'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'visited'|'collected'>;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];

export function chalkAllows(s:Progress):boolean{return frameAllows(s);}
export function chalkPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===FRAME_ROOM&&to.id===CHALK_ROOM||from.id===CHALK_ROOM&&to.id===FRAME_ROOM;
}
function lane(room:RoomDef,[x,t,b]:Face,inside:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inside]!=='#')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===CHALK_GATE;
}
export function chalkLinked(frame?:RoomDef,chalk?:RoomDef):boolean{
  if(!frame||!chalk||!frame.secret||!chalk.secret||!isAuthoredFrame(frame)||!isAuthoredChalk(chalk))return false;
  const f=L.frame,c=L.chalk;
  return frame.x*CELL_W+f[0]+1===chalk.x*CELL_W+c[0]&&frame.y*CELL_H+f[1]===chalk.y*CELL_H+c[1]&&
    f[2]-f[1]===c[2]-c[1]&&lane(frame,f,-1)&&lane(chalk,c,1);
}
export function chalkCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!chalkPair(from,to))return false;
  const leaving=from.id===CHALK_ROOM;
  if(!chalkLinked(leaving?to:from,leaving?from:to))return false;
  const [edge,t,b]=leaving?L.chalk:L.frame;
  return dir===(leaving?'l':'r')&&(x===edge||x===edge+(leaving?-1:1))&&y>=t&&y<=b;
}
export function chalkGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==CHALK_GATE)return;
  const match=([x,t]:Face)=>at[0]===x&&at[1]===t;
  if(isAuthoredFrame(room)&&match(L.frame))return !!room.secret&&chalkAllows(s)&&lane(room,L.frame,-1);
  if(isAuthoredChalk(room)&&match(L.chalk))return !!room.secret&&chalkAllows(s)&&lane(room,L.chalk,1);
  return undefined;
}

export function chalkCheckpoint(s:Archive,hall?:RoomDef,frame?:RoomDef,chalk?:RoomDef,drop?:RoomDef,roots?:RoomDef):Stand|undefined{
  if(!chalk||!s.visited.includes(CHALK_ROOM)||!chalkAllows(s)||!chalkLinked(frame,chalk)||
    !frameCheckpoint(s,hall,frame,drop,roots))return;
  const [x,y]=L.start,starts=chalk.ents?.filter(e=>e.type==='start')??[];
  if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&chalk.rows[y-1]?.[x]==='.'&&
    chalk.rows[y]?.[x]==='.'&&chalk.rows[y+1]?.[x]==='#')return L.start;
  return undefined;
}
export function chalkCheckpointFallback(s:Archive,prior?:RoomDef,hall?:RoomDef,frame?:RoomDef,drop?:RoomDef,roots?:RoomDef):string{
  // Prefer the real prior tea over inventing a new rest stop in either
  // backstage room. An authentic recorded Frame is an alternate dry return.
  if(prior&&prior.id!==CHALK_ROOM&&prior.id!==FRAME_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save')){
    const fallback=frameCheckpointFallback(s,prior,hall,drop,roots);
    if(fallback===prior.id)return fallback;
  }
  if(frameCheckpoint(s,hall,frame,drop,roots))return FRAME_ROOM;
  return frameCheckpointFallback(s,prior?.id===CHALK_ROOM?undefined:prior,hall,drop,roots);
}
