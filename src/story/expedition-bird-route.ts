import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {BIRD_ROOM,BIRD_GATE,BIRD_LAYOUT as L,isAuthoredBird} from '../world/bird-route';
import {UPPER_PIER_ROOM,UPPER_PIER_LAYOUT,isAuthoredUpperPier,upperPierCheckpoint} from '../world/expedition-upper-pier';
import {LAKE_THREADS_LAYOUT,LAKE_THREADS_MASK,LAKE_THREADS_ROOM} from '../world/expedition-lake-threads';
import {WATER_GAUGE_WEST,waterGaugeCheckpoint} from '../world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../world/fann-salt-lift';
import {SOGD_PUBLIC} from '../world/sogd-evacuation';
import {spyNetReady} from './expedition-spy-checkpoint';

type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'>;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
const positive=(v:unknown):boolean=>v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
export function birdAllows(s:Progress):boolean{return spyNetReady(s.flags);}
export function birdPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===UPPER_PIER_ROOM&&to.id===BIRD_ROOM||from.id===BIRD_ROOM&&to.id===UPPER_PIER_ROOM;
}
function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===r-l+1&&gates[0]?.h===1&&gates[0]?.flag===BIRD_GATE;
}
export function birdLinked(crown?:RoomDef,bird?:RoomDef):boolean{
  if(!crown||!bird||!isAuthoredUpperPier(crown)||!isAuthoredBird(bird))return false;
  const c=L.crown,b=L.bird;
  return crown.x*CELL_W+c[0]===bird.x*CELL_W+b[0]&&bird.y*CELL_H+b[2]+1===crown.y*CELL_H+c[2]&&
    c[1]-c[0]===b[1]-b[0]&&hatch(crown,c,1)&&hatch(bird,b,-1);
}
export function birdCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!birdPair(from,to))return false;
  const leaving=from.id===BIRD_ROOM;
  if(!birdLinked(leaving?to:from,leaving?from:to))return false;
  const [l,r,edge]=leaving?L.bird:L.crown;
  return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
}
export function birdGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==BIRD_GATE)return;
  const match=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(isAuthoredUpperPier(room)&&match(L.crown))return birdAllows(s)&&hatch(room,L.crown,1);
  if(isAuthoredBird(room)&&match(L.bird))return birdAllows(s)&&hatch(room,L.bird,-1);
  return undefined;
}
function crownReturn(s:Archive,crown?:RoomDef,threads?:RoomDef):boolean{
  if(!crown||!threads||!isAuthoredUpperPier(crown)||threads.id!==LAKE_THREADS_ROOM||threads.w!==6||threads.h!==2||
    threads.footprint?.join('/')!==LAKE_THREADS_MASK.join('/')||threads.x+threads.w!==crown.x||
    upperPierCheckpoint(s)!==UPPER_PIER_ROOM||
    ![WATER_GAUGE_WEST,FANN_SALT_LIFT_BRAKE,SOGD_PUBLIC].every(k=>positive(s.flags[k as string]))||
    !(positive(s.flags['boss:dark'])||s.bosses.includes('dark')))return false;
  const [cx,ct,cb]=UPPER_PIER_LAYOUT.threads,[tx,tt,tb]=LAKE_THREADS_LAYOUT.east,offset=(threads.y-crown.y)*CELL_H;
  if(tt+offset!==ct||tb+offset!==cb)return false;
  for(const [room,x,t,b] of [[crown,cx,ct,cb],[threads,tx,tt,tb]] as const){
    if(room.rows[b+1]?.[x]!=='#')return false;
    for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.')return false;
    const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
    if(gates.length!==1||gates[0]?.flag!==WATER_GAUGE_WEST||(gates[0]?.w??1)!==1||gates[0]?.h!==b-t+1)return false;
  }
  return true;
}
export function birdCheckpoint(s:Archive,crown?:RoomDef,bird?:RoomDef,threads?:RoomDef):Stand|undefined{
  if(!bird||!s.visited.includes(BIRD_ROOM)||!birdAllows(s)||!birdLinked(crown,bird)||!crownReturn(s,crown,threads))return;
  const [x,y]=L.start,starts=bird.ents?.filter(e=>e.type==='start')??[];
  if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&bird.rows[y-1]?.[x]==='.'&&
    bird.rows[y]?.[x]==='.'&&bird.rows[y+1]?.[x]==='#')return L.start;
  return undefined;
}
export function birdCheckpointFallback(s:Archive,prior?:RoomDef,crown?:RoomDef,threads?:RoomDef):string{
  if(prior&&prior.id!==BIRD_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(crownReturn(s,crown,threads))return UPPER_PIER_ROOM;
  return waterGaugeCheckpoint(s);
}
