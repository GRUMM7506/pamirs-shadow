import type {SaveData} from '../game/save';
import {CLAY_ROOM,isAuthoredClay} from '../world/clay-route';
import {DYE_GATE,DYE_LAYOUT as D,DYE_ROOM,isAuthoredDye} from '../world/dye-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SOGD_GATE_INSIDE,isAuthoredGateInside} from '../world/sogd-evacuation';
import {clayPositive} from './expedition-clay';

type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'visited'>;
type Face=readonly [number,number,number];
type Side='u'|'d'|'l'|'r';
export type DyeBranch='clay'|'inside';

export function dyeAllows(s:Progress):boolean{return clayPositive(s.flags[DYE_GATE]);}

function shutter(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===DYE_GATE;
}
function vertical(room:RoomDef,[left,right,y]:Face,inward:1|-1):boolean{
  for(let x=left;x<=right;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inward]?.[x]!=='.')return false;
  return shutter(room,left,y,right-left+1,1);
}
function horizontal(room:RoomDef,[x,top,bottom]:Face,inward:1|-1):boolean{
  if(room.rows[bottom+1]?.[x]!=='#'||room.rows[bottom+1]?.[x+inward]!=='#')return false;
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return shutter(room,x,top,1,bottom-top+1);
}

export function dyeLinked(dye:RoomDef|undefined,other:RoomDef|undefined,branch:DyeBranch):boolean{
  if(!dye||!other||!isAuthoredDye(dye))return false;
  if(branch==='clay'){
    const d=D.clay.dye,c=D.clay.clay;
    return isAuthoredClay(other)&&dye.x*CELL_W+d[0]===other.x*CELL_W+c[0]&&
      dye.y*CELL_H+d[2]===other.y*CELL_H+c[2]+1&&d[1]-d[0]===c[1]-c[0]&&vertical(dye,d,1)&&vertical(other,c,-1);
  }
  const d=D.inside.dye,g=D.inside.inside;
  return isAuthoredGateInside(other)&&other.x===-28&&other.y===10&&dye.x*CELL_W+d[0]+1===other.x*CELL_W+g[0]&&
    dye.y*CELL_H+d[1]===other.y*CELL_H+g[1]&&d[2]-d[1]===g[2]-g[1]&&horizontal(dye,d,-1)&&horizontal(other,g,1);
}

export function dyeGateProof(room:RoomDef,flag:string,s:Progress):boolean|undefined{
  if(flag!==DYE_GATE)return undefined;
  if(isAuthoredDye(room)&&(vertical(room,D.clay.dye,1)||horizontal(room,D.inside.dye,-1))||
    isAuthoredClay(room)&&vertical(room,D.clay.clay,-1)||
    isAuthoredGateInside(room)&&room.x===-28&&room.y===10&&horizontal(room,D.inside.inside,1))return dyeAllows(s);
  return undefined;
}

export function dyePair(from:RoomDef,to:RoomDef):DyeBranch|undefined{
  const neighbor=from.id===DYE_ROOM?to.id:to.id===DYE_ROOM?from.id:'';
  return neighbor===CLAY_ROOM?'clay':neighbor===SOGD_GATE_INSIDE?'inside':undefined;
}

export function dyeCrossing(from:RoomDef,to:RoomDef,branch:DyeBranch,dir:Side,x:number,y:number):boolean{
  const leaving=from.id===DYE_ROOM;
  if(!dyeLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='clay'){
    const [l,r]=leaving?D.clay.dye:D.clay.clay;
    return dir===(leaving?'u':'d')&&x>=l&&x<=r;
  }
  const [,t,b]=leaving?D.inside.dye:D.inside.inside;
  return dir===(leaving?'r':'l')&&y>=t&&y<=b;
}

export function dyeCheckpointReady(s:Archive,dye?:RoomDef,clay?:RoomDef,inside?:RoomDef):boolean{
  if(!dye||!s.visited.includes(DYE_ROOM)||!dyeAllows(s)||
    !(dyeLinked(dye,clay,'clay')||dyeLinked(dye,inside,'inside')))return false;
  const [x,y]=D.start,starts=dye.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&dye.rows[y-1]?.[x]==='.'&&
    dye.rows[y]?.[x]==='.'&&dye.rows[y+1]?.[x]==='#';
}

/** Prefer the player's known dry approach; the normal Clay/ruins recovery still runs. */
export function dyeFallback(s:Archive,dye?:RoomDef,clay?:RoomDef,inside?:RoomDef):string{
  if(s.visited.includes(CLAY_ROOM)&&dyeAllows(s)&&dyeLinked(dye,clay,'clay'))return CLAY_ROOM;
  if(s.visited.includes(SOGD_GATE_INSIDE)&&inside&&isAuthoredGateInside(inside)&&inside.x===-28&&inside.y===10)return SOGD_GATE_INSIDE;
  return CLAY_ROOM;
}
