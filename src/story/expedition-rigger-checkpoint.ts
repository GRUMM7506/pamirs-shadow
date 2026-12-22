import type {SaveData} from '../game/save';
import {LAKE_THREADS_LAYOUT,LAKE_THREADS_MASK,LAKE_THREADS_ROOM} from '../world/expedition-lake-threads';
import {UPPER_PIER_LAYOUT,UPPER_PIER_ROOM,isAuthoredUpperPier,upperPierCheckpoint} from '../world/expedition-upper-pier';
import {WATER_GAUGE_WEST} from '../world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../world/fann-salt-lift';
import {RIGGER_LAYOUT,RIGGER_ROOM,isAuthoredRigger} from '../world/rigger-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SOGD_PUBLIC} from '../world/sogd-evacuation';
import {riggerFloatReady} from './expedition-rigger';

const positive=(value:unknown):boolean=>value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;

/** This horizontal run of one-way boards is flush with the Crown's floor,
 * not an open fall. The paired Rigger roof below is genuinely clear. */
export function riggerLinked(crown:RoomDef|undefined,rigger:RoomDef|undefined):boolean {
  if(!crown||!rigger||!isAuthoredUpperPier(crown)||!isAuthoredRigger(rigger))return false;
  const [cl,cr,cy]=RIGGER_LAYOUT.crown.crown,[rl,rr,ry]=RIGGER_LAYOUT.crown.rigger;
  if(crown.x*CELL_W+cl!==rigger.x*CELL_W+rl||crown.y*CELL_H+cy+1!==rigger.y*CELL_H+ry||cr-cl!==rr-rl)return false;
  for(let offset=0;offset<=cr-cl;offset++){
    const x=cl+offset,u=rl+offset;
    if(crown.rows[cy]?.[x]!=='='||crown.rows[cy-1]?.[x]!=='.'||crown.rows[cy-2]?.[x]!=='.'||
      rigger.rows[ry]?.[u]!=='.'||rigger.rows[ry+1]?.[u]!=='.')return false;
  }
  return !([[crown,cl,cr,cy],[rigger,rl,rr,ry]] as const).some(([room,l,r,y])=>
    room.ents?.some(e=>e.type==='gate'&&e.x<=r&&e.x+Number(e.w??1)>l&&e.y<=y&&e.y+Number(e.h??1)>y));
}

function threadsReturnLinked(crown:RoomDef,threads:RoomDef|undefined):boolean {
  if(!threads||threads.id!==LAKE_THREADS_ROOM||threads.w!==6||threads.h!==2||
    threads.footprint?.join('/')!==LAKE_THREADS_MASK.join('/')||threads.x+threads.w!==crown.x)return false;
  const [cx,ct,cb]=UPPER_PIER_LAYOUT.threads,[tx,tt,tb]=LAKE_THREADS_LAYOUT.east;
  const offset=(threads.y-crown.y)*CELL_H;
  if(tt+offset!==ct||tb+offset!==cb)return false;
  for(const [room,x,t,b] of [[crown,cx,ct,cb],[threads,tx,tt,tb]] as const){
    if(room.rows[b+1]?.[x]!=='#')return false;
    for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.')return false;
    const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
    if(gates.length!==1||gates[0]?.flag!==WATER_GAUGE_WEST||(gates[0]?.w??1)!==1||gates[0]?.h!==b-t+1)return false;
  }
  return true;
}

export function riggerCheckpointReady(s:Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'>,
  rigger:RoomDef|undefined,crown:RoomDef|undefined,threads:RoomDef|undefined):boolean{
  if(!rigger||!crown||!riggerLinked(crown,rigger)||!threadsReturnLinked(crown,threads)||
    !(s.visited.includes(RIGGER_ROOM)||riggerFloatReady(s.flags))||upperPierCheckpoint(s)!==UPPER_PIER_ROOM||
    ![WATER_GAUGE_WEST,FANN_SALT_LIFT_BRAKE,SOGD_PUBLIC].every(k=>positive(s.flags[k]))||
    !(positive(s.flags['boss:dark'])||s.bosses.includes('dark')))return false;
  const [x,y]=RIGGER_LAYOUT.start,starts=rigger.ents?.filter(e=>e.type==='start');
  return starts?.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&rigger.rows[y+1]?.[x]==='#'&&
    rigger.rows[y]?.[x]==='.'&&rigger.rows[y-1]?.[x]==='.';
}
