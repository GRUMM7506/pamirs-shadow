import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {FANN_AIR_ROOM,isAuthoredFannAir} from '../world/fann-air-pockets';
import {airCheckpoint} from '../world/expedition-fann-air';
import {FANN_DRAIN_LATCH} from '../world/fann-drain';
import {FRAME_ROOM,isAuthoredFrame} from '../world/frame-route';
import {UNDER_NEGATIVE_ROOM,UNDER_NEGATIVE_ENTRY_GATE,UNDER_NEGATIVE_EXIT_GATE,UNDER_NEGATIVE_LAYOUT as L,isAuthoredUnderNegative} from '../world/negative-route';
import {frameCheckpoint} from './expedition-frame-route';
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'|'collected'>;
export type NegativeBranch='air'|'frame';
export const NEGATIVE_DISCOVERY=UNDER_NEGATIVE_EXIT_GATE;
export function negativeDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[NEGATIVE_DISCOVERY]===1;}
export function negativeAllows(branch:NegativeBranch,s:Progress):boolean{return branch==='air'?Array.isArray(s.abilities)&&s.abilities.includes('double')&&Number.isFinite(s.flags[FANN_DRAIN_LATCH])&&(s.flags[FANN_DRAIN_LATCH]??0)>0:negativeDiscovered(s);}
function side(r:RoomDef,[x,t,b]:Face,inward:1|-1,flag:string):boolean{
 for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
 return r.rows[b+1]?.[x]==='#'&&r.rows[b+1]?.[x+inward]==='#'&&gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===flag;
}
export function negativePair(a:RoomDef,b:RoomDef):NegativeBranch|undefined{
 const other=a.id===UNDER_NEGATIVE_ROOM?b.id:b.id===UNDER_NEGATIVE_ROOM?a.id:undefined;
 return other===FANN_AIR_ROOM?'air':other===FRAME_ROOM?'frame':undefined;
}
export function negativeLinked(negative:Neighbor,other:Neighbor,branch:NegativeBranch):boolean{
 if(!negative||!other||!isAuthoredUnderNegative(negative)||negative.secret!==true)return false;
 if(branch==='air'?!isAuthoredFannAir(other):!isAuthoredFrame(other)||other.secret!==true)return false;
 const left=branch==='air'?other:negative,right=branch==='air'?negative:other,a=branch==='air'?L.air:L.east,b=branch==='air'?L.west:L.frame;
 const flag=branch==='air'?UNDER_NEGATIVE_ENTRY_GATE:UNDER_NEGATIVE_EXIT_GATE;
 return left.x*CELL_W+a[0]+1===right.x*CELL_W+b[0]&&left.y*CELL_H+a[1]===right.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&side(left,a,-1,flag)&&side(right,b,1,flag);
}
export function negativeCrossing(from:RoomDef,to:RoomDef,branch:NegativeBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(negativePair(from,to)!==branch)return false;
 const local=from.id===UNDER_NEGATIVE_ROOM;if(!negativeLinked(local?from:to,local?to:from,branch))return false;
 const east=branch==='air'?!local:local,[e,t,b]=local?(branch==='air'?L.west:L.east):(branch==='air'?L.air:L.frame);
 return dir===(east?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(east?1:-1));
}
export function negativeGateFace(room:RoomDef,at:readonly[number,number],negative:Neighbor,air:Neighbor,frame:Neighbor):boolean|undefined{
 if(room.id===UNDER_NEGATIVE_ROOM&&at[0]===L.west[0]&&at[1]===L.west[1])return negativeLinked(room,air,'air');
 if(room.id===UNDER_NEGATIVE_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return negativeLinked(room,frame,'frame');
 if(room.id===FANN_AIR_ROOM&&at[0]===L.air[0]&&at[1]===L.air[1])return negativeLinked(negative,room,'air');
 if(room.id===FRAME_ROOM&&at[0]===L.frame[0]&&at[1]===L.frame[1])return negativeLinked(negative,room,'frame');
}
export function negativeGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,negative:Neighbor,air:Neighbor,frame:Neighbor):boolean|undefined{
 const branch=flag===UNDER_NEGATIVE_ENTRY_GATE?'air':flag===UNDER_NEGATIVE_EXIT_GATE?'frame':undefined;if(!branch)return;
 const face=room.id===UNDER_NEGATIVE_ROOM?(branch==='air'?L.west:L.east):branch==='air'&&room.id===FANN_AIR_ROOM?L.air:branch==='frame'&&room.id===FRAME_ROOM?L.frame:undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[1]))return false;
 return negativeAllows(branch,s)&&negativeGateFace(room,[face[0],face[1]],negative,air,frame)===true;
}
export type NegativeNeighbors={negative:Neighbor;air:Neighbor;frame:Neighbor;hall:Neighbor;drop:Neighbor;roots:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';}
function airRoot(s:Archive,n:NegativeNeighbors):boolean{return s.visited.includes(FANN_AIR_ROOM)&&!!n.air&&isAuthoredFannAir(n.air)&&airCheckpoint(s.flags,s.bosses)===FANN_AIR_ROOM;}
function oldFrameRoot(s:Archive,n:NegativeNeighbors):boolean{return !!frameCheckpoint(s,n.hall,n.frame,n.drop,n.roots);}
export function negativeCheckpoint(s:Archive,n:NegativeNeighbors):string{
 const starts=n.negative?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.negative,L.start);
 if(s.visited.includes(UNDER_NEGATIVE_ROOM)&&actual&&((airRoot(s,n)&&negativeAllows('air',s)&&negativeLinked(n.negative,n.air,'air'))||
   (oldFrameRoot(s,n)&&negativeDiscovered(s)&&negativeLinked(n.negative,n.frame,'frame'))))return UNDER_NEGATIVE_ROOM;
 if(airRoot(s,n))return FANN_AIR_ROOM;
 if(oldFrameRoot(s,n))return FRAME_ROOM;
 return airCheckpoint(s.flags,s.bosses)===FANN_AIR_ROOM?'k_fann_return':airCheckpoint(s.flags,s.bosses);
}
