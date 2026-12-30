import type {SaveData} from '../game/save';
import {ASH_GATE,ASH_LAYOUT as A,ASH_ROOM,isAuthoredAsh} from '../world/ash-route';
import {CLAY_ROOM,isAuthoredClay} from '../world/clay-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {clayAllows} from './expedition-clay-route';

type Progress=Pick<SaveData,'flags'|'bosses'>;
type Face=readonly [number,number,number];

export function ashAllows(s:Progress):boolean{return clayAllows(s,'gate');}

function face(room:RoomDef,[l,r,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inward]?.[x]!=='.')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===r-l+1&&gates[0]?.h===1&&gates[0]?.flag===ASH_GATE;
}

export function ashLinked(ash:RoomDef|undefined,clay:RoomDef|undefined):boolean{
  if(!ash||!clay||!isAuthoredAsh(ash)||!isAuthoredClay(clay))return false;
  const s=A.clay.ash,c=A.clay.clay;
  return ash.x*CELL_W+s[0]===clay.x*CELL_W+c[0]&&ash.y*CELL_H+s[2]+1===clay.y*CELL_H+c[2]&&
    s[1]-s[0]===c[1]-c[0]&&face(ash,s,-1)&&face(clay,c,1);
}

export function ashGateProof(room:RoomDef,flag:string,s:Progress):boolean|undefined{
  if(flag===ASH_GATE&&(isAuthoredAsh(room)&&face(room,A.clay.ash,-1)||
    isAuthoredClay(room)&&face(room,A.clay.clay,1)))return ashAllows(s);
  return undefined;
}

export function ashPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===ASH_ROOM&&to.id===CLAY_ROOM||from.id===CLAY_ROOM&&to.id===ASH_ROOM;
}

export function ashCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number):boolean{
  const leaving=from.id===ASH_ROOM;
  if(!ashLinked(leaving?from:to,leaving?to:from))return false;
  const [l,r]=leaving?A.clay.ash:A.clay.clay;
  return dir===(leaving?'d':'u')&&x>=l&&x<=r;
}

export function ashCheckpointReady(s:Pick<SaveData,'flags'|'bosses'|'visited'>,ash?:RoomDef,clay?:RoomDef):boolean{
  if(!ash||!s.visited.includes(ASH_ROOM)||!ashAllows(s)||!ashLinked(ash,clay))return false;
  const [x,y]=A.start,starts=ash.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&ash.rows[y-1]?.[x]==='.'&&
    ash.rows[y]?.[x]==='.'&&ash.rows[y+1]?.[x]==='#';
}
