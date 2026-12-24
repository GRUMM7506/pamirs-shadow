import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {UNDER_HALL_ROOM,isAuthoredUnderHall} from '../world/under-hall-route';
import {FRAME_ROOM,FRAME_GATE,FRAME_LAYOUT as L,isAuthoredFrame} from '../world/frame-route';
import {underHallCheckpoint} from './expedition-under-hall-progress';

type Progress=Pick<SaveData,'abilities'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'visited'|'collected'>;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];

export function frameAllows(s:Progress):boolean{
  return Array.isArray(s.abilities)&&s.abilities.includes('double');
}
export function framePair(from:RoomDef,to:RoomDef):boolean{
  return from.id===UNDER_HALL_ROOM&&to.id===FRAME_ROOM||from.id===FRAME_ROOM&&to.id===UNDER_HALL_ROOM;
}
function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===r-l+1&&gates[0]?.h===1&&gates[0]?.flag===FRAME_GATE;
}
export function frameLinked(hall?:RoomDef,frame?:RoomDef):boolean{
  if(!hall||!frame||!hall.secret||!frame.secret||!isAuthoredUnderHall(hall)||!isAuthoredFrame(frame))return false;
  const h=L.hall,f=L.frame;
  return hall.x*CELL_W+h[0]===frame.x*CELL_W+f[0]&&hall.y*CELL_H+h[2]+1===frame.y*CELL_H+f[2]&&
    h[1]-h[0]===f[1]-f[0]&&hatch(hall,h,-1)&&hatch(frame,f,1);
}
export function frameCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!framePair(from,to))return false;
  const leaving=from.id===FRAME_ROOM;
  if(!frameLinked(leaving?to:from,leaving?from:to))return false;
  const [l,r,edge]=leaving?L.frame:L.hall;
  return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?-1:1));
}

/** The old Double apertures elsewhere and any other Hall proof are not this gate. */
export function frameGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==FRAME_GATE)return;
  const match=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(isAuthoredUnderHall(room)&&match(L.hall))return !!room.secret&&frameAllows(s)&&hatch(room,L.hall,-1);
  if(isAuthoredFrame(room)&&match(L.frame))return !!room.secret&&frameAllows(s)&&hatch(room,L.frame,1);
  return undefined;
}
export function frameCheckpoint(s:Archive,hall?:RoomDef,frame?:RoomDef,drop?:RoomDef,roots?:RoomDef):Stand|undefined{
  if(!frame||!s.visited.includes(FRAME_ROOM)||!s.visited.includes(UNDER_HALL_ROOM)||!frameAllows(s)||
    !frameLinked(hall,frame)||underHallCheckpoint(s,hall,drop,roots)!==UNDER_HALL_ROOM)return;
  const [x,y]=L.start,starts=frame.ents?.filter(e=>e.type==='start')??[];
  if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&frame.rows[y-1]?.[x]==='.'&&
    frame.rows[y]?.[x]==='.'&&frame.rows[y+1]?.[x]==='#')return L.start;
  return undefined;
}
export function frameCheckpointFallback(s:Archive,prior?:RoomDef,hall?:RoomDef,drop?:RoomDef,roots?:RoomDef):string{
  const previous=underHallCheckpoint(s,hall,drop,roots);
  // Preserve the native Hall tea even in old purse-bearing imports, and
  // any actual earlier known samovar. A new frame address isn't a rest stop.
  if(prior&&prior.id!==FRAME_ROOM&&prior.id!==UNDER_HALL_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return previous;
}
