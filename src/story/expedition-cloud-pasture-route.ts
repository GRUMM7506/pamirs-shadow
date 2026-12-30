import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {CLOUD_PASTURE_GATE,CLOUD_PASTURE_LAYOUT as C,CLOUD_PASTURE_ROOM,isAuthoredCloudPasture} from '../world/cloud-pasture-route';
import {SHEARS_ROOM,isAuthoredShears} from '../world/shears-route';
import {shearsAllows,shearsCheckpoint,shearsCheckpointFallback} from './expedition-shears-route';
import type {SaltStepNeighbors} from './expedition-salt-step-route';

type Progress=Pick<SaveData,'abilities'|'flags'>;
type Archive=Parameters<typeof shearsCheckpoint>[0];
type Face=readonly [number,number,number];
type Stand=readonly [number,number];

export function cloudPastureAllows(s:Progress):boolean{return shearsAllows(s);}

function lane(room:RoomDef,[x,top,bottom]:Face,inside:1|-1):boolean{
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  if(room.rows[bottom+1]?.[x]!=='#'||room.rows[bottom+1]?.[x+inside]!=='#')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===top)??[];
  return gates.length===1&&gates[0]?.w===1&&gates[0]?.h===bottom-top+1&&gates[0]?.flag===CLOUD_PASTURE_GATE;
}

export function cloudPastureLinked(shears?:RoomDef,cloud?:RoomDef):boolean{
  if(!shears||!cloud||!isAuthoredShears(shears)||!isAuthoredCloudPasture(cloud))return false;
  const s=C.shears,n=C.cloud;
  return shears.x*CELL_W+s[0]+1===cloud.x*CELL_W+n[0]&&
    shears.y*CELL_H+s[1]===cloud.y*CELL_H+n[1]&&n[2]-n[1]===s[2]-s[1]&&
    lane(shears,s,-1)&&lane(cloud,n,1);
}

export function cloudPasturePair(from:RoomDef,to:RoomDef):boolean{
  return from.id===SHEARS_ROOM&&to.id===CLOUD_PASTURE_ROOM||from.id===CLOUD_PASTURE_ROOM&&to.id===SHEARS_ROOM;
}

export function cloudPastureCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const leaving=from.id===CLOUD_PASTURE_ROOM;
  if(!cloudPastureLinked(leaving?to:from,leaving?from:to))return false;
  const [edge,top,bottom]=leaving?C.cloud:C.shears;
  const collar=edge+(leaving?-1:1);
  return dir===(leaving?'l':'r')&&(x===edge||x===collar)&&y>=top&&y<=bottom;
}

export function cloudPastureGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly [number,number]):boolean|undefined{
  if(flag!==CLOUD_PASTURE_GATE||!at)return;
  const cloud=isAuthoredCloudPasture(room),shears=isAuthoredShears(room);
  if(!cloud&&!shears)return;
  const face=cloud?C.cloud:C.shears;
  if(at[0]!==face[0]||at[1]!==face[1])return;
  return cloudPastureAllows(s)&&lane(room,face,cloud?1:-1);
}

export function cloudPastureCheckpoint(s:Archive,shears?:RoomDef,cloud?:RoomDef):Stand|undefined{
  if(!cloud||!s.visited.includes(CLOUD_PASTURE_ROOM)||!cloudPastureAllows(s)||!cloudPastureLinked(shears,cloud))return;
  const [x,y]=C.start,starts=cloud.ents?.filter(e=>e.type==='start')??[];
  if(starts.length!==1||starts[0]?.x!==x||starts[0]?.y!==y)return;
  if(cloud.rows[y-1]?.[x]==='.'&&cloud.rows[y]?.[x]==='.'&&cloud.rows[y+1]?.[x]==='#')return C.start;
  return undefined;
}

export function cloudPastureCheckpointFallback(s:Archive,prior?:RoomDef,shears?:RoomDef,satchel?:RoomDef,step?:RoomDef,neighbors:SaltStepNeighbors={}):string{
  if(prior&&prior.id!==CLOUD_PASTURE_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(shearsCheckpoint(s,satchel,shears))return SHEARS_ROOM;
  return shearsCheckpointFallback(s,prior,satchel,step,neighbors);
}
