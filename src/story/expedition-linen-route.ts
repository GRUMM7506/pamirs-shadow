import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {MILL_DRYING_ROOM,MILL_DRYING_LAYOUT,isAuthoredMillDrying,millDryingLinked} from '../world/expedition-mill-drying';
import {MILL_ROOF_ROOM,MILL_ROOF_LAYOUT,isAuthoredMillRoof,millRoofCheckpoint} from '../world/expedition-mill-roof';
import {VARZOB_LINEN_ROOM,VARZOB_LINEN_ENTRY_GATE,VARZOB_LINEN_EXIT_GATE,VARZOB_LINEN_LAYOUT as L,isAuthoredVarzobLinen} from '../world/linen-route';
import {dryingBrakeAllows,dryingBrakeCheckpoint} from './expedition-drying-brake-checkpoint';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Parameters<typeof dryingBrakeCheckpoint>[0];
export type LinenBranch='drying'|'roof';
export const LINEN_DISCOVERY=VARZOB_LINEN_EXIT_GATE;
export function linenDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[LINEN_DISCOVERY]===1;}
export function linenAllows(branch:LinenBranch,s:Progress):boolean{return branch==='drying'?dryingBrakeAllows('drying',s):linenDiscovered(s);}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,flag:string,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
 return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===flag;
}
export function linenPair(a:RoomDef,b:RoomDef):LinenBranch|undefined{
 const id=a.id===VARZOB_LINEN_ROOM?b.id:b.id===VARZOB_LINEN_ROOM?a.id:undefined;
 return id===MILL_DRYING_ROOM?'drying':id===MILL_ROOF_ROOM?'roof':undefined;
}
export function linenLinked(linen:Neighbor,neighbor:Neighbor,branch:LinenBranch):boolean{
 if(!linen||!neighbor||!isAuthoredVarzobLinen(linen)||linen.secret!==true)return false;
 if(branch==='drying'?!isAuthoredMillDrying(neighbor):!isAuthoredMillRoof(neighbor))return false;
 const upper=branch==='drying'?linen:neighbor,lower=branch==='drying'?neighbor:linen;
 const a=branch==='drying'?L.bottom:MILL_ROOF_LAYOUT.futureSecret,b=branch==='drying'?MILL_DRYING_LAYOUT.linen:L.roof;
 const flag=branch==='drying'?VARZOB_LINEN_ENTRY_GATE:VARZOB_LINEN_EXIT_GATE;
 return upper.x*CELL_W+a[0]===lower.x*CELL_W+b[0]&&upper.y*CELL_H+a[2]+1===lower.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&
  hatch(upper,a,-1,flag,branch==='roof'?'=':'.')&&hatch(lower,b,1,flag);
}
export function linenCrossing(from:RoomDef,to:RoomDef,branch:LinenBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(linenPair(from,to)!==branch)return false;
 const local=from.id===VARZOB_LINEN_ROOM;
 if(!linenLinked(local?from:to,local?to:from,branch))return false;
 const upper=branch==='drying'?local:!local;
 const [l,r,edge]=local?(branch==='drying'?L.bottom:L.roof):(branch==='drying'?MILL_DRYING_LAYOUT.linen:MILL_ROOF_LAYOUT.futureSecret);
 return dir===(upper?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(upper?1:-1));
}
export function linenGateFace(room:RoomDef,at:readonly[number,number],linen:Neighbor,drying:Neighbor,roof:Neighbor):boolean|undefined{
 if(room.id===VARZOB_LINEN_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return linenLinked(room,drying,'drying');
 if(room.id===VARZOB_LINEN_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return linenLinked(room,roof,'roof');
 if(room.id===MILL_DRYING_ROOM&&at[0]===MILL_DRYING_LAYOUT.linen[0]&&at[1]===MILL_DRYING_LAYOUT.linen[2])return linenLinked(linen,room,'drying');
 if(room.id===MILL_ROOF_ROOM&&at[0]===MILL_ROOF_LAYOUT.futureSecret[0]&&at[1]===MILL_ROOF_LAYOUT.futureSecret[2])return linenLinked(linen,room,'roof');
}
export function linenGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,linen:Neighbor,drying:Neighbor,roof:Neighbor):boolean|undefined{
 const branch=flag===VARZOB_LINEN_ENTRY_GATE?'drying':flag===VARZOB_LINEN_EXIT_GATE?'roof':undefined;
 if(!branch)return;
 if(!linenAllows(branch,s))return false;
 const face=room.id===VARZOB_LINEN_ROOM?(branch==='drying'?L.bottom:L.roof):branch==='drying'&&room.id===MILL_DRYING_ROOM?MILL_DRYING_LAYOUT.linen:
  branch==='roof'&&room.id===MILL_ROOF_ROOM?MILL_ROOF_LAYOUT.futureSecret:undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[2]))return false;
 return linenGateFace(room,[face[0],face[2]],linen,drying,roof)===true;
}
export type LinenNeighbors={linen:Neighbor;drying:Neighbor;roof:Neighbor;drive:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{
 return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';
}
function dryingRoot(s:Archive,n:LinenNeighbors):boolean{return s.visited.includes(MILL_DRYING_ROOM)&&linenAllows('drying',s)&&millDryingLinked(n.drive,n.drying)&&dryStand(n.drying,MILL_DRYING_LAYOUT.start);}
export function linenCheckpoint(s:Archive,n:LinenNeighbors):string{
 const rooted=dryingRoot(s,n);
 const visited=s.visited.includes(VARZOB_LINEN_ROOM),starts=n.linen?.ents?.filter(e=>e.type==='start')??[];
 const actualStart=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.linen,L.start);
 if(visited&&actualStart&&rooted&&linenLinked(n.linen,n.drying,'drying'))return VARZOB_LINEN_ROOM;
 return rooted?MILL_DRYING_ROOM:dryingBrakeCheckpoint(s,undefined,undefined,n.drying,n.drive);
}
export function linenRoofResume(s:Archive,n:LinenNeighbors):readonly[number,number]|undefined{
 // Old archives retain their original entry. Only a genuine alternative
 // through the discovered Linen may use this separate dry lower landing.
 if(millRoofCheckpoint(s)===MILL_ROOF_ROOM)return;
 if(linenCheckpoint(s,n)!==VARZOB_LINEN_ROOM||!linenDiscovered(s)||!s.visited.includes(MILL_ROOF_ROOM)||!linenLinked(n.linen,n.roof,'roof')||!dryStand(n.roof,L.roofSafe))return;
 return L.roofSafe;
}
