import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {HORN_ROOM,HORN_CLOUD_GATE,HORN_THREADS_GATE,HORN_LAYOUT as H,isAuthoredHorn} from '../world/horn-route';
import {CLOUD_PASTURE_ROOM,isAuthoredCloudPasture} from '../world/cloud-pasture-route';
import {LAKE_THREADS_ROOM,LAKE_THREADS_MASK,threadsCheckpoint} from '../world/expedition-lake-threads';
import {cloudPastureCheckpoint,cloudPastureCheckpointFallback} from './expedition-cloud-pasture-route';
import {saltStepAllows,type SaltStepNeighbors} from './expedition-salt-step-route';

export type HornBranch='cloud'|'threads';
type Progress=Pick<SaveData,'abilities'|'flags'>;
type Archive=Parameters<typeof cloudPastureCheckpoint>[0];
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
export type HornNeighbors=Readonly<Partial<Record<HornBranch,RoomDef|undefined>>>;
export const HORN_THREADS_ENTERED='horn_threads_entered';

export function hornAllows(branch:HornBranch,s:Progress):boolean{return saltStepAllows(branch==='cloud'?'rock':'spur',s);}

function isThreads(r:RoomDef):boolean{
  return r.id===LAKE_THREADS_ROOM&&r.x===-25&&r.y===-17&&r.w===6&&r.h===2&&
    r.footprint?.join('/')===LAKE_THREADS_MASK.join('/');
}
function gate(room:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===w&&gates[0]?.h===h&&gates[0]?.flag===flag;
}
function lane(room:RoomDef,[x,t,b]:Face,inside:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  return room.rows[b+1]?.[x]==='#'&&room.rows[b+1]?.[x+inside]==='#'&&gate(room,x,t,1,b-t+1,HORN_CLOUD_GATE);
}
function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  return gate(room,l,y,r-l+1,1,HORN_THREADS_GATE);
}

export function hornLinked(horn?:RoomDef,neighbor?:RoomDef,branch:HornBranch='cloud'):boolean{
  if(!horn||!neighbor||!isAuthoredHorn(horn))return false;
  if(branch==='cloud'){
    const h=H.cloud.horn,n=H.cloud.cloud;
    return isAuthoredCloudPasture(neighbor)&&neighbor.x*CELL_W+n[0]+1===horn.x*CELL_W+h[0]&&
      neighbor.y*CELL_H+n[1]===horn.y*CELL_H+h[1]&&n[2]-n[1]===h[2]-h[1]&&
      lane(horn,h,1)&&lane(neighbor,n,-1);
  }
  const h=H.threads.horn,n=H.threads.threads;
  return isThreads(neighbor)&&horn.x*CELL_W+h[0]===neighbor.x*CELL_W+n[0]&&
    horn.y*CELL_H+h[2]+1===neighbor.y*CELL_H+n[2]&&h[1]-h[0]===n[1]-n[0]&&
    hatch(horn,h,-1)&&hatch(neighbor,n,1);
}

export function hornPair(from:RoomDef,to:RoomDef):HornBranch|undefined{
  const other=from.id===HORN_ROOM?to.id:to.id===HORN_ROOM?from.id:'';
  return other===CLOUD_PASTURE_ROOM?'cloud':other===LAKE_THREADS_ROOM?'threads':undefined;
}

export function hornCrossing(from:RoomDef,to:RoomDef,branch:HornBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const leaving=from.id===HORN_ROOM;
  if(!hornLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='cloud'){
    const [edge,t,b]=leaving?H.cloud.horn:H.cloud.cloud;
    return dir===(leaving?'l':'r')&&(x===edge||x===edge+(leaving?-1:1))&&y>=t&&y<=b;
  }
  const [l,r,edge]=leaving?H.threads.horn:H.threads.threads;
  return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
}

/** The older West shutters and composite gates in Cloud/Threads are unrelated. */
export function hornGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at)return;
  const match=(x:number,y:number)=>at[0]===x&&at[1]===y;
  if(flag===HORN_CLOUD_GATE){
    if(isAuthoredHorn(room)&&match(H.cloud.horn[0],H.cloud.horn[1]))return hornAllows('cloud',s)&&lane(room,H.cloud.horn,1);
    if(isAuthoredCloudPasture(room)&&match(H.cloud.cloud[0],H.cloud.cloud[1]))return hornAllows('cloud',s)&&lane(room,H.cloud.cloud,-1);
  }else if(flag===HORN_THREADS_GATE){
    if(isAuthoredHorn(room)&&match(H.threads.horn[0],H.threads.horn[2]))return hornAllows('threads',s)&&hatch(room,H.threads.horn,-1);
    if(isThreads(room)&&match(H.threads.threads[0],H.threads.threads[2]))return hornAllows('threads',s)&&hatch(room,H.threads.threads,1);
  }
  return undefined;
}

function stand(room:RoomDef,[x,y]:Stand):boolean{
  return room.rows[y-1]?.[x]==='.'&&room.rows[y]?.[x]==='.'&&room.rows[y+1]?.[x]==='#';
}

export function hornCheckpoint(s:Archive,horn?:RoomDef,neighbors:HornNeighbors={}):Stand|undefined{
  if(!horn||!s.visited.includes(HORN_ROOM)||!isAuthoredHorn(horn))return;
  const starts=horn.ents?.filter(e=>e.type==='start')??[];
  if(starts.length!==1||starts[0]?.x!==H.start[0]||starts[0]?.y!==H.start[1])return;
  if(hornAllows('cloud',s)&&hornLinked(horn,neighbors.cloud,'cloud')&&stand(horn,H.start))return H.start;
  if(hornAllows('threads',s)&&hornLinked(horn,neighbors.threads,'threads')&&stand(horn,H.threadsStart))return H.threadsStart;
  return undefined;
}

/** New southern arrival is an address receipt, not a historic gauge opening. */
export function hornThreadsResume(s:Archive,horn?:RoomDef,threads?:RoomDef):Stand|undefined{
  if(!threads||s.flags[HORN_THREADS_ENTERED]!==1||!s.visited.includes(HORN_ROOM)||
    !s.visited.includes(LAKE_THREADS_ROOM)||!hornAllows('threads',s)||!hornLinked(horn,threads,'threads'))return;
  return stand(threads,H.threadsResume)?H.threadsResume:undefined;
}

export function hornCheckpointFallback(s:Archive,prior?:RoomDef,horn?:RoomDef,neighbors:HornNeighbors={},
  shears?:RoomDef,satchel?:RoomDef,step?:RoomDef,stepNeighbors:SaltStepNeighbors={}):string{
  if(prior&&prior.id!==HORN_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(cloudPastureCheckpoint(s,shears,neighbors.cloud))return CLOUD_PASTURE_ROOM;
  if(hornThreadsResume(s,horn,neighbors.threads))return LAKE_THREADS_ROOM;
  if(neighbors.threads&&isThreads(neighbors.threads)&&s.visited.includes(LAKE_THREADS_ROOM)&&threadsCheckpoint(s)===LAKE_THREADS_ROOM)return LAKE_THREADS_ROOM;
  return cloudPastureCheckpointFallback(s,prior,shears,satchel,step,stepNeighbors);
}
