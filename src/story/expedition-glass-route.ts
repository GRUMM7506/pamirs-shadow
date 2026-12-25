import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {POOL_ROOM} from '../world/expedition-underground-pool';
import {isAuthoredPool} from '../world/pool-heart';
import {GLOW_ROOM} from '../world/expedition-glow';
import {isAuthoredGlow} from '../world/glow-canonical';
import {SOGD_PUBLIC} from '../world/sogd-evacuation';
import {FANN_GLASS_ROOM,FANN_GLASS_ENTRY_GATE,FANN_GLASS_EXIT_GATE,FANN_GLASS_LAYOUT as L,isAuthoredFannGlass} from '../world/glass-route';
import {lakeDoorPositive} from './expedition-lake-door-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'>;
export type GlassBranch='pool'|'glow';
export const GLASS_DISCOVERY=FANN_GLASS_EXIT_GATE;
export function glassDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[GLASS_DISCOVERY]===1;}
export function glassAllows(branch:GlassBranch,s:Progress):boolean{return branch==='pool'?s.abilities.includes('double')&&s.abilities.includes('swim'):glassDiscovered(s);}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,flag:string,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
 return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===flag;
}
export function glassPair(a:RoomDef,b:RoomDef):GlassBranch|undefined{
 const id=a.id===FANN_GLASS_ROOM?b.id:b.id===FANN_GLASS_ROOM?a.id:undefined;
 return id===POOL_ROOM?'pool':id===GLOW_ROOM?'glow':undefined;
}
export function glassLinked(glass:Neighbor,other:Neighbor,branch:GlassBranch):boolean{
 if(!glass||!other||!isAuthoredFannGlass(glass)||glass.secret!==true)return false;
 if(branch==='pool'?!(isAuthoredPool(other)&&other.w===6&&other.h===2):!isAuthoredGlow(other))return false;
 const upper=branch==='pool'?other:glass,lower=branch==='pool'?glass:other;
 const a=branch==='pool'?L.pool:L.bottom,b=branch==='pool'?L.roof:L.glow;
 const flag=branch==='pool'?FANN_GLASS_ENTRY_GATE:FANN_GLASS_EXIT_GATE;
 return upper.x*CELL_W+a[0]===lower.x*CELL_W+b[0]&&upper.y*CELL_H+a[2]+1===lower.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&
  hatch(upper,a,-1,flag,branch==='pool'?'=':'.')&&hatch(lower,b,1,flag);
}
export function glassCrossing(from:RoomDef,to:RoomDef,branch:GlassBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(glassPair(from,to)!==branch)return false;
 const local=from.id===FANN_GLASS_ROOM;if(!glassLinked(local?from:to,local?to:from,branch))return false;
 const upper=branch==='pool'?!local:local;
 const [l,r,e]=local?(branch==='pool'?L.roof:L.bottom):(branch==='pool'?L.pool:L.glow);
 return dir===(upper?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(upper?1:-1));
}
export function glassGateFace(room:RoomDef,at:readonly[number,number],glass:Neighbor,pool:Neighbor,glow:Neighbor):boolean|undefined{
 if(room.id===FANN_GLASS_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return glassLinked(room,pool,'pool');
 if(room.id===FANN_GLASS_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return glassLinked(room,glow,'glow');
 if(room.id===POOL_ROOM&&at[0]===L.pool[0]&&at[1]===L.pool[2])return glassLinked(glass,room,'pool');
 if(room.id===GLOW_ROOM&&at[0]===L.glow[0]&&at[1]===L.glow[2])return glassLinked(glass,room,'glow');
}
export function glassGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,glass:Neighbor,pool:Neighbor,glow:Neighbor):boolean|undefined{
 const branch=flag===FANN_GLASS_ENTRY_GATE?'pool':flag===FANN_GLASS_EXIT_GATE?'glow':undefined;if(!branch)return;
 const face=room.id===FANN_GLASS_ROOM?(branch==='pool'?L.roof:L.bottom):branch==='pool'&&room.id===POOL_ROOM?L.pool:branch==='glow'&&room.id===GLOW_ROOM?L.glow:undefined;
 // Preserve the historical generic composite ability key if it is ever
 // used by another gate. The new unique receipt is always strict numeric1.
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[2]))return flag===FANN_GLASS_EXIT_GATE?false:undefined;
 return glassAllows(branch,s)&&glassGateFace(room,[face[0],face[2]],glass,pool,glow)===true;
}
export type GlassNeighbors={glass:Neighbor;pool:Neighbor;glow:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{
 return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';
}
export function glassCheckpoint(s:Archive,n:GlassNeighbors):string{
 const publicRoot=lakeDoorPositive(s.flags[SOGD_PUBLIC]);
 const poolRoot=publicRoot&&s.visited.includes(POOL_ROOM)&&!!n.pool&&isAuthoredPool(n.pool);
 const glowRoot=publicRoot&&s.visited.includes(GLOW_ROOM)&&!!n.glow&&isAuthoredGlow(n.glow);
 const starts=n.glass?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.glass,L.start);
 if(s.visited.includes(FANN_GLASS_ROOM)&&actual&&((poolRoot&&glassAllows('pool',s)&&glassLinked(n.glass,n.pool,'pool'))||
   (glowRoot&&glassDiscovered(s)&&glassLinked(n.glass,n.glow,'glow'))))return FANN_GLASS_ROOM;
 if(poolRoot)return POOL_ROOM;
 if(glowRoot)return GLOW_ROOM;
 return publicRoot?'k_crystal':'r_sogd_names';
}
