import type { SaveData } from '../game/save';
import { CLOUD_WHEEL_ROOM,isAuthoredCloudWheel } from '../world/expedition-cloud-wheel';
import { MILL_DRIVE_RETURN } from '../world/expedition-mill-drive';
import { isAuthoredMillSluice,MILL_SLUICE_ROOM } from '../world/expedition-mill-sluice';
import { isAuthoredMillStore,MILL_STORE_ROOM } from '../world/expedition-mill-store';
import { FLUME_LAYOUT,FLUME_ROOM,isAuthoredFlume,FLUME_WHEEL_GATE,FLUME_STORE_GATE,FLUME_SLUICE_GATE,FLUME_SHORE_GATE } from '../world/flume-route';
import { CELL_H,CELL_W,type RoomDef } from '../world/room';
import { UPPER_BEACON } from '../world/varzob-cliff';
import { flumeDriveKnown } from './expedition-flume';

export type FlumeBranch='wheel'|'store'|'sluice'|'shore';
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Dir='l'|'r'|'u'|'d';
type Face=readonly [number,number,number];
const IDS={wheel:CLOUD_WHEEL_ROOM,store:MILL_STORE_ROOM,sluice:MILL_SLUICE_ROOM,shore:'l_shore'} as const;
const FLAGS={wheel:FLUME_WHEEL_GATE,store:FLUME_STORE_GATE,sluice:FLUME_SLUICE_GATE,shore:FLUME_SHORE_GATE} as const;
const BRANCHES:readonly FlumeBranch[]=['wheel','store','sluice','shore'];
const positive=(v:unknown):boolean=>v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;

export function flumeAllows(branch:FlumeBranch,s:Progress):boolean{
  switch(branch){
    case 'wheel':return flumeDriveKnown(s.flags);
    case 'store':return s.abilities.includes('swim');
    case 'sluice':return s.abilities.includes('double')&&positive(s.flags[MILL_DRIVE_RETURN]);
    case 'shore':return s.abilities.includes('swim')&&positive(s.flags[UPPER_BEACON]);
  }
}
function rightNeighbor(branch:FlumeBranch,d:RoomDef):boolean{
  switch(branch){
    case 'wheel':return isAuthoredCloudWheel(d);
    case 'store':return isAuthoredMillStore(d);
    case 'sluice':return isAuthoredMillSluice(d);
    case 'shore':return d.id===IDS.shore&&d.x===-4&&d.y===-10&&d.w===3&&d.h===3&&d.footprint?.join('/')==='110/011/001';
  }
}
function onNeighbor(branch:FlumeBranch):Face{
  switch(branch){
    case 'wheel':return FLUME_LAYOUT.wheel.wheel;
    case 'store':return FLUME_LAYOUT.store.store;
    case 'sluice':return FLUME_LAYOUT.sluice.sluice;
    case 'shore':return FLUME_LAYOUT.shore.shore;
  }
}
function atGate(d:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const m=d.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y);
  return m?.length===1&&m[0]?.flag===flag&&(m[0].w??1)===w&&m[0].h===h;
}
function dryHorizontal(r:RoomDef,[x,top,bottom]:Face,flag:string):boolean{
  const floor=r.rows[bottom+1]?.[x];
  for(let y=top;y<=bottom;y++)if(r.rows[y]?.[x]!=='.')return false;
  return (floor==='#'||floor==='=')&&atGate(r,x,top,1,bottom-top+1,flag);
}
function dryVertical(r:RoomDef,[left,right,y]:Face,flag:string,upper:boolean):boolean{
  for(let x=left;x<=right;x++){
    const cut=r.rows[y]?.[x],inside=r.rows[y+(upper?-1:1)]?.[x];
    if((cut!=='.'&&!(upper&&cut==='='))||(inside!=='.'&&!(upper&&inside==='=')))return false;
  }
  return atGate(r,left,y,right-left+1,1,flag);
}

/** Check exact geometry and both paired authored shutters. Presence in the
 * world/atlas alone, an invented flag, or a broken half-face is not proof. */
export function flumeLinked(flume:RoomDef|undefined,other:RoomDef|undefined,branch:FlumeBranch):boolean{
  if(!flume||!other||!isAuthoredFlume(flume)||!rightNeighbor(branch,other))return false;
  const f=FLUME_LAYOUT[branch].flume,n=onNeighbor(branch),flag=FLAGS[branch];
  if(branch==='store'||branch==='sluice'){
    return flume.x*CELL_W+f[0]+1===other.x*CELL_W+n[0]&&
      flume.y*CELL_H+f[1]===other.y*CELL_H+n[1]&&f[2]-f[1]===n[2]-n[1]&&
      dryHorizontal(flume,f,flag)&&dryHorizontal(other,n,flag);
  }
  const upper=branch==='wheel'?other:flume,lower=branch==='wheel'?flume:other;
  const top=branch==='wheel'?n:f,bottom=branch==='wheel'?f:n;
  return upper.x*CELL_W+top[0]===lower.x*CELL_W+bottom[0]&&top[1]-top[0]===bottom[1]-bottom[0]&&
    upper.y*CELL_H+top[2]+1===lower.y*CELL_H+bottom[2]&&
    dryVertical(upper,top,flag,true)&&dryVertical(lower,bottom,flag,false);
}

export function flumePairBranch(from:RoomDef,to:RoomDef):FlumeBranch|null{
  if(from.id!==FLUME_ROOM&&to.id!==FLUME_ROOM)return null;
  const other=from.id===FLUME_ROOM?to:from;
  return BRANCHES.find(k=>IDS[k]===other.id)??null;
}

export function flumeCrossingMatches(from:RoomDef,to:RoomDef,branch:FlumeBranch,dir:Dir,x:number,y:number):boolean{
  const local=from.id===FLUME_ROOM;
  if(!flumeLinked(local?from:to,local?to:from,branch))return false;
  const f=local?FLUME_LAYOUT[branch].flume:onNeighbor(branch);
  if(branch==='store'||branch==='sluice')return dir===(local?'r':'l')&&y>=f[1]&&y<=f[2];
  return dir===((branch==='wheel')===local?'u':'d')&&x>=f[0]&&x<=f[1];
}

/** Only the three new composite/receipt gates need custom evaluation.
 * Store already resolves native ab:swim identically in every world. */
export function flumeGateProof(d:RoomDef,flag:string,s:Progress):boolean|undefined{
  if(flag===FLUME_STORE_GATE)return undefined;
  const k=BRANCHES.find(k=>FLAGS[k]===flag);
  return k&&(isAuthoredFlume(d)||rightNeighbor(k,d))?flumeAllows(k,s):undefined;
}
