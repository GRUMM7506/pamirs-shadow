import type {SaveData} from '../game/save';
import {EMPTY_NEST_GATE,EMPTY_NEST_LAYOUT,EMPTY_NEST_ROOM,isAuthoredEmptyNest} from '../world/empty-nest-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SPLIT_ROOM,isAuthoredSplit} from '../world/split-route';
import {splitShoreAllowed,splitShoreCheckpoint} from './expedition-split-shore-checkpoint';

type Neighbor=RoomDef|undefined;
type Archive=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>;
type Face=readonly [number,number,number];
export const emptyNestAllowed=splitShoreAllowed;

function openFace(room:RoomDef,[x,top,bottom]:Face,inward:1|-1):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===top)??[];
  if(gates.length!==1||(gates[0]?.w??1)!==1||gates[0]?.h!==bottom-top+1||gates[0]?.flag!==EMPTY_NEST_GATE)return false;
  if(room.rows[bottom+1]?.[x]!=='#'||room.rows[bottom+1]?.[x+inward]!=='#')return false;
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return true;
}

export function emptyNestGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>):boolean|undefined{
  if(flag!==EMPTY_NEST_GATE)return undefined;
  if(isAuthoredEmptyNest(room)&&openFace(room,EMPTY_NEST_LAYOUT.split.nest,-1))return emptyNestAllowed(s);
  if(isAuthoredSplit(room)&&openFace(room,EMPTY_NEST_LAYOUT.split.split,1))return emptyNestAllowed(s);
  return undefined;
}

export function emptyNestLinked(nest:Neighbor,split:Neighbor):boolean{
  if(!nest||!split||!isAuthoredEmptyNest(nest)||!isAuthoredSplit(split))return false;
  const [nx,nt,nb]=EMPTY_NEST_LAYOUT.split.nest,[sx,st,sb]=EMPTY_NEST_LAYOUT.split.split;
  return nest.x*CELL_W+nx+1===split.x*CELL_W+sx&&nest.y*CELL_H+nt===split.y*CELL_H+st&&nb-nt===sb-st&&
    openFace(nest,EMPTY_NEST_LAYOUT.split.nest,-1)&&openFace(split,EMPTY_NEST_LAYOUT.split.split,1);
}

export function emptyNestPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===EMPTY_NEST_ROOM&&b.id===SPLIT_ROOM||a.id===SPLIT_ROOM&&b.id===EMPTY_NEST_ROOM;
}

export function emptyNestCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',y:number):boolean{
  const right=from.id===EMPTY_NEST_ROOM;
  if(!emptyNestLinked(right?from:to,right?to:from))return false;
  const [,top,bottom]=right?EMPTY_NEST_LAYOUT.split.nest:EMPTY_NEST_LAYOUT.split.split;
  return dir===(right?'r':'l')&&y>=top&&y<=bottom;
}

export function emptyNestCheckpoint(s:Archive,nest:Neighbor,split:Neighbor,reed:Neighbor,basket:Neighbor):string{
  if(nest&&s.visited.includes(EMPTY_NEST_ROOM)&&emptyNestAllowed(s)&&emptyNestLinked(nest,split)){
    const [x,y]=EMPTY_NEST_LAYOUT.start,starts=nest.ents?.filter(e=>e.type==='start')??[];
    if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&nest.rows[y]?.[x]==='.'&&
      nest.rows[y-1]?.[x]==='.'&&nest.rows[y+1]?.[x]==='#')return EMPTY_NEST_ROOM;
  }
  return splitShoreCheckpoint(s,split,reed,basket);
}
