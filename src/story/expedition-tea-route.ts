import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {HORN_ROOM,isAuthoredHorn} from '../world/horn-route';
import {TEA_ROOM,TEA_GATE,TEA_LAYOUT as L,isAuthoredTea} from '../world/tea-route';
import {hornAllows,hornCheckpoint,hornCheckpointFallback,type HornNeighbors} from './expedition-horn-route';
import type {SaltStepNeighbors} from './expedition-salt-step-route';

type Progress=Pick<SaveData,'abilities'|'flags'>;
type Archive=Parameters<typeof hornCheckpoint>[0];
type Face=readonly[number,number,number];
type Stand=readonly[number,number];

export function teaAllows(s:Progress):boolean{return hornAllows('cloud',s);}

export function teaPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===HORN_ROOM&&to.id===TEA_ROOM||from.id===TEA_ROOM&&to.id===HORN_ROOM;
}

function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===r-l+1&&gates[0]?.h===1&&gates[0]?.flag===TEA_GATE;
}

export function teaLinked(horn?:RoomDef,tea?:RoomDef):boolean{
  if(!horn||!tea||!isAuthoredHorn(horn)||!isAuthoredTea(tea))return false;
  const h=L.horn,t=L.tea;
  return horn.x*CELL_W+h[0]===tea.x*CELL_W+t[0]&&tea.y*CELL_H+t[2]+1===horn.y*CELL_H+h[2]&&
    h[1]-h[0]===t[1]-t[0]&&hatch(horn,h,1)&&hatch(tea,t,-1);
}
export function teaCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!teaPair(from,to))return false;
  const leaving=from.id===TEA_ROOM;
  if(!teaLinked(leaving?to:from,leaving?from:to))return false;
  const [l,r,edge]=leaving?L.tea:L.horn;
  return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
}

export function teaGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==TEA_GATE)return;
  const match=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(isAuthoredHorn(room)&&match(L.horn))return teaAllows(s)&&hatch(room,L.horn,1);
  if(isAuthoredTea(room)&&match(L.tea))return teaAllows(s)&&hatch(room,L.tea,-1);
  return undefined;
}

export function teaCheckpoint(s:Archive,horn?:RoomDef,tea?:RoomDef):Stand|undefined{
  if(!tea||!s.visited.includes(TEA_ROOM)||!teaAllows(s)||!teaLinked(horn,tea))return;
  const [x,y]=L.start,starts=tea.ents?.filter(e=>e.type==='start')??[];
  if(starts.length!==1||starts[0]?.x!==x||starts[0]?.y!==y)return;
  if(tea.rows[y-1]?.[x]==='.'&&tea.rows[y]?.[x]==='.'&&tea.rows[y+1]?.[x]==='#')return L.start;
  return undefined;
}

export function teaCheckpointFallback(s:Archive,prior?:RoomDef,horn?:RoomDef,neighbors:HornNeighbors={},
  shears?:RoomDef,satchel?:RoomDef,step?:RoomDef,stepNeighbors:SaltStepNeighbors={}):string{
  if(prior&&prior.id!==TEA_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(hornCheckpoint(s,horn,neighbors))return HORN_ROOM;
  return hornCheckpointFallback(s,prior?.id===TEA_ROOM?undefined:prior,horn,neighbors,shears,satchel,step,stepNeighbors);
}
