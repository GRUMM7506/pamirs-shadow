import type {SaveData} from '../game/save';
import {LINE_ROOM} from '../world/line-route';
import {REST_GATE,REST_LAYOUT as R,REST_ROOM,isAuthoredRest} from '../world/rest-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {VAULT_ROOM,isAuthoredVault} from '../world/vault-route';
import {vaultAllows} from './expedition-vault-route';

type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'visited'>;
type Face=readonly [number,number,number];

export function restAllows(s:Progress):boolean{return vaultAllows(s);}

function hatch(r:RoomDef,[left,right,y]:Face,inward:1|-1):boolean{
  for(let x=left;x<=right;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!=='.')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===left&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===right-left+1&&gates[0]?.h===1&&gates[0]?.flag===REST_GATE;
}

export function restLinked(rest?:RoomDef,vault?:RoomDef):boolean{
  if(!rest||!vault||!isAuthoredRest(rest)||!isAuthoredVault(vault))return false;
  const r=R.vault.rest,v=R.vault.vault;
  return rest.x*CELL_W+r[0]===vault.x*CELL_W+v[0]&&rest.y*CELL_H+r[2]===vault.y*CELL_H+v[2]+1&&
    r[1]-r[0]===v[1]-v[0]&&hatch(rest,r,1)&&hatch(vault,v,-1);
}

export function restGateProof(room:RoomDef,flag:string,s:Progress):boolean|undefined{
  if(flag===REST_GATE&&(isAuthoredRest(room)&&hatch(room,R.vault.rest,1)||
    isAuthoredVault(room)&&hatch(room,R.vault.vault,-1)))return restAllows(s);
  return undefined;
}

export function restPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===REST_ROOM&&to.id===VAULT_ROOM||from.id===VAULT_ROOM&&to.id===REST_ROOM;
}

export function restCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number):boolean{
  const leaving=from.id===REST_ROOM;
  if(!restLinked(leaving?from:to,leaving?to:from))return false;
  const [a,b]=leaving?R.vault.rest:R.vault.vault;
  return dir===(leaving?'u':'d')&&x>=a&&x<=b;
}

export function restCheckpointReady(s:Archive,rest?:RoomDef,vault?:RoomDef):boolean{
  if(!rest||!s.visited.includes(REST_ROOM)||!restAllows(s)||!restLinked(rest,vault))return false;
  const [x,y]=R.start,start=rest.ents?.filter(e=>e.type==='start')??[];
  return start.length===1&&start[0]?.x===x&&start[0]?.y===y&&rest.rows[y-1]?.[x]==='.'&&
    rest.rows[y]?.[x]==='.'&&rest.rows[y+1]?.[x]==='#';
}

export function restCheckpointFallback(s:Archive,rest?:RoomDef,vault?:RoomDef,prior?:RoomDef):string{
  if(vault&&s.visited.includes(VAULT_ROOM)&&restAllows(s)&&restLinked(rest,vault))return VAULT_ROOM;
  if(prior&&prior.id!==REST_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return restAllows(s)&&s.visited.includes(LINE_ROOM)?LINE_ROOM:'c_roof';
}
