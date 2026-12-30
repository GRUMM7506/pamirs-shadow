import type {SaveData} from '../game/save';
import {LINE_ROOM,isAuthoredLine} from '../world/line-route';
import {THRESHOLD} from '../world/panjakent-threshold';
import {REST_LAYOUT} from '../world/rest-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {VAULT_GATE,VAULT_LAYOUT as V,VAULT_ROOM,VAULT_WORKSHOP_OPEN,isAuthoredVault} from '../world/vault-route';
import {clayPositive} from './expedition-clay';
import {vaultWorkshopOpened} from './expedition-vault';

type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'visited'>;
type Face=readonly [number,number,number];

export function vaultAllows(s:Progress):boolean{return clayPositive(s.flags[THRESHOLD.witnessed]);}

function shutter(r:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===flag;
}
function mouth(r:RoomDef,[x,top,bottom]:Face,inward:1|-1):boolean{
  if(r.rows[bottom+1]?.[x]!=='#'||r.rows[bottom+1]?.[x+inward]!=='#')return false;
  for(let y=top;y<=bottom;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  return shutter(r,x,top,1,bottom-top+1,VAULT_GATE);
}

export function vaultLinked(vault?:RoomDef,line?:RoomDef):boolean{
  if(!vault||!line||!isAuthoredVault(vault)||!isAuthoredLine(line))return false;
  const v=V.line.vault,l=V.line.line;
  return vault.x*CELL_W+v[0]+1===line.x*CELL_W+l[0]&&vault.y*CELL_H+v[1]===line.y*CELL_H+l[1]&&
    v[2]-v[1]===l[2]-l[1]&&mouth(vault,v,-1)&&mouth(line,l,1);
}

export function vaultWorkshopMounted(room:RoomDef):boolean{
  if(!isAuthoredVault(room))return false;
  const [x,y,w,h]=V.challenge.gate;
  for(let ty=y;ty<y+h;ty++)for(let tx=x;tx<x+w;tx++)if(room.rows[ty]?.[tx]!=='.')return false;
  return room.rows[y-1]?.[x]==='#'&&room.rows[y+h]?.[x]==='#'&&shutter(room,x,y,w,h,VAULT_WORKSHOP_OPEN);
}

/** The optional lower grille is just the other mouth into the old workshop,
 * never the approach to the Potter's Shelter. Both mounts share its old flag. */
export function vaultLowerGrilleMounted(room:RoomDef):boolean{
  if(!vaultWorkshopMounted(room))return false;
  const [x,y,w,h]=REST_LAYOUT.workshopGrille;
  for(let tx=x;tx<x+w;tx++)if(room.rows[y]?.[tx]!=='.'||
    room.rows[y-1]?.[tx]!=='='||room.rows[y+2]?.[tx]!=='=')return false;
  return shutter(room,x,y,w,h,VAULT_WORKSHOP_OPEN);
}

export function vaultGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly [number,number]):boolean|undefined{
  if(flag===VAULT_GATE&&(isAuthoredVault(room)&&mouth(room,V.line.vault,-1)||
      isAuthoredLine(room)&&mouth(room,V.line.line,1)))return vaultAllows(s);
  if(flag===VAULT_WORKSHOP_OPEN){
    const [ux,uy]=V.challenge.gate,[lx,ly]=REST_LAYOUT.workshopGrille;
    if(isAuthoredVault(room)&&at?.[0]===lx&&at[1]===ly)return vaultLowerGrilleMounted(room)&&vaultWorkshopOpened(s);
    if((!at||at[0]===ux&&at[1]===uy)&&vaultWorkshopMounted(room))return vaultWorkshopOpened(s);
  }
  return undefined;
}

export function vaultPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===LINE_ROOM&&to.id===VAULT_ROOM||from.id===VAULT_ROOM&&to.id===LINE_ROOM;
}

export function vaultCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',y:number):boolean{
  const leaving=from.id===VAULT_ROOM;
  if(!vaultLinked(leaving?from:to,leaving?to:from))return false;
  const [,t,b]=leaving?V.line.vault:V.line.line;
  return dir===(leaving?'r':'l')&&y>=t&&y<=b;
}

export function vaultCheckpointReady(s:Archive,vault?:RoomDef,line?:RoomDef):boolean{
  if(!vault||!s.visited.includes(VAULT_ROOM)||!vaultAllows(s)||!vaultLinked(vault,line))return false;
  const [x,y]=V.start,start=vault.ents?.filter(e=>e.type==='start')??[];
  return start.length===1&&start[0]?.x===x&&start[0]?.y===y&&vault.rows[y-1]?.[x]==='.'&&
    vault.rows[y]?.[x]==='.'&&vault.rows[y+1]?.[x]==='#';
}

export function vaultCheckpointFallback(s:Archive,vault?:RoomDef,line?:RoomDef,prior?:RoomDef):string{
  if(line&&s.visited.includes(LINE_ROOM)&&vaultAllows(s)&&vaultLinked(vault,line))return LINE_ROOM;
  if(prior&&prior.id!==VAULT_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return 'c_roof';
}
