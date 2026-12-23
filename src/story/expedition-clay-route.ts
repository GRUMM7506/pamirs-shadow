import type {SaveData} from '../game/save';
import {CLAY_LAYOUT as L,CLAY_LIFT_GATE,CLAY_ROOM,CLAY_WEST_GATE,isAuthoredClay} from '../world/clay-route';
import {FANN_SALT_LIFT_ROOM,isAuthoredFannSaltLift,saltLiftCheckpoint} from '../world/fann-salt-lift';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SOGD_GATE_TOP,isAuthoredGateTop} from '../world/sogd-evacuation';
import {SOGD_NAMES} from '../world/sogd-names';
import {clayPositive} from './expedition-clay';

type Progress=Pick<SaveData,'flags'|'bosses'>;
type Archive=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>;
type Face=readonly [number,number,number];
export type ClayBranch='lift'|'gate';

export function clayAllows(s:Progress,branch:ClayBranch):boolean{
  return clayPositive(s.flags[CLAY_WEST_GATE])&&
    (branch==='gate'||s.bosses.includes('dark')||clayPositive(s.flags['boss:dark']));
}

function gate(room:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const ents=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return ents.length===1&&(ents[0]?.w??1)===w&&ents[0]?.h===h&&ents[0]?.flag===flag;
}
function vertical(room:RoomDef,[l,r,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=r;x++){
    if(room.rows[y]?.[x]!=='.'||room.rows[y+inward]?.[x]!=='.')return false;
  }
  return gate(room,l,y,r-l+1,1,CLAY_LIFT_GATE);
}
function horizontal(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inward]!=='#')return false;
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return gate(room,x,t,1,b-t+1,CLAY_WEST_GATE);
}

export function clayLinked(room:RoomDef|undefined,neighbor:RoomDef|undefined,branch:ClayBranch):boolean{
  if(!room||!neighbor||!isAuthoredClay(room))return false;
  if(branch==='lift'){
    const c=L.lift.clay,k=L.lift.lift;
    return isAuthoredFannSaltLift(neighbor)&&room.x*CELL_W+c[0]===neighbor.x*CELL_W+k[0]&&
      room.y*CELL_H+c[2]+1===neighbor.y*CELL_H+k[2]&&c[1]-c[0]===k[1]-k[0]&&vertical(room,c,-1)&&vertical(neighbor,k,1);
  }
  const c=L.gate.clay,g=L.gate.gate;
  return isAuthoredGateTop(neighbor)&&room.x*CELL_W+c[0]+1===neighbor.x*CELL_W+g[0]&&
    room.y*CELL_H+c[1]===neighbor.y*CELL_H+g[1]&&c[2]-c[1]===g[2]-g[1]&&horizontal(room,c,-1)&&horizontal(neighbor,g,1);
}

export function clayGateProof(room:RoomDef,flag:string,s:Progress):boolean|undefined{
  if(flag===CLAY_LIFT_GATE&&(isAuthoredClay(room)&&vertical(room,L.lift.clay,-1)||
    isAuthoredFannSaltLift(room)&&vertical(room,L.lift.lift,1)))return clayAllows(s,'lift');
  if(flag===CLAY_WEST_GATE&&(isAuthoredClay(room)&&horizontal(room,L.gate.clay,-1)||
    isAuthoredGateTop(room)&&horizontal(room,L.gate.gate,1)))return clayAllows(s,'gate');
  return undefined;
}

export function clayPair(from:RoomDef,to:RoomDef):ClayBranch|undefined{
  const other=from.id===CLAY_ROOM?to.id:to.id===CLAY_ROOM?from.id:'';
  return other===FANN_SALT_LIFT_ROOM?'lift':other===SOGD_GATE_TOP?'gate':undefined;
}

export function clayCrossing(from:RoomDef,to:RoomDef,branch:ClayBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const outward=from.id===CLAY_ROOM;
  if(!clayLinked(outward?from:to,outward?to:from,branch))return false;
  if(branch==='lift'){
    const [l,r]=outward?L.lift.clay:L.lift.lift;
    return dir===(outward?'d':'u')&&x>=l&&x<=r;
  }
  const [,t,b]=outward?L.gate.clay:L.gate.gate;
  return dir===(outward?'r':'l')&&y>=t&&y<=b;
}

function dry(room:RoomDef,[x,y]:readonly [number,number]):boolean{
  return room.rows[y-1]?.[x]==='.'&&room.rows[y]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}

export function clayCheckpoint(s:Archive,room?:RoomDef,lift?:RoomDef,west?:RoomDef,prior?:RoomDef)
  :{id:string;stand?:readonly [number,number]}{
  if(room&&s.visited.includes(CLAY_ROOM)){
    if(clayAllows(s,'lift')&&clayLinked(room,lift,'lift')&&dry(room,L.starts.west))return {id:CLAY_ROOM,stand:L.starts.west};
    if(clayAllows(s,'gate')&&clayLinked(room,west,'gate')&&dry(room,L.starts.east))return {id:CLAY_ROOM,stand:L.starts.east};
  }
  if(prior&&prior.id!==CLAY_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return {id:prior.id};
  if(s.visited.includes(FANN_SALT_LIFT_ROOM)&&clayAllows(s,'lift')&&saltLiftCheckpoint(s)===FANN_SALT_LIFT_ROOM)
    return {id:FANN_SALT_LIFT_ROOM};
  if(s.visited.includes(SOGD_GATE_TOP))return {id:SOGD_GATE_TOP};
  return {id:clayAllows(s,'gate')||s.visited.includes(SOGD_NAMES.room)?SOGD_NAMES.room:'c_roof'};
}

export function claySkin(room:RoomDef):boolean{
  const [x,t,,b]=L.plug;
  return isAuthoredClay(room)&&room.rows[t]?.[x]==='%'&&room.rows[b]?.[x]==='%'&&
    room.rows[t-1]?.[x]==='#'&&room.rows[b+1]?.[x]==='#';
}
