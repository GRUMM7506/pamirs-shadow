import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {MEASURE,MEASURE_PIVOT,isAuthoredMeasurePivot,measurePivotLinked} from '../world/market-measure';
import {FANN_SCALE_ROOM,isAuthoredFannScale,scaleCheckpoint} from '../world/fann-scale';
import {RUINS_COIN_ROOM,RUINS_COIN_ENTRY_GATE,RUINS_COIN_EXIT_GATE,RUINS_COIN_LAYOUT as L,isAuthoredRuinsCoin} from '../world/coin-route';
import {SOGD_PUBLIC} from '../world/sogd-evacuation';
import {FANN_SALT_LIFT_BRAKE} from '../world/fann-salt-lift';
import {lakeDoorPositive} from './expedition-lake-door-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'>;
export type CoinBranch='pivot'|'scale';
export const COIN_DISCOVERY=RUINS_COIN_EXIT_GATE;
export const COIN_ENTRY_FLAGS=[SOGD_PUBLIC,FANN_SALT_LIFT_BRAKE,MEASURE.left,MEASURE.right] as const;
export function coinDiscovered(s:Progress):boolean{return s.flags[COIN_DISCOVERY]===1;}
export function coinAllows(branch:CoinBranch,s:Progress):boolean{return branch==='pivot'?COIN_ENTRY_FLAGS.every(k=>lakeDoorPositive(s.flags[k])):coinDiscovered(s);}
function authoredScale(r:RoomDef):boolean{return isAuthoredFannScale(r)&&r.x===-35&&r.y===-7;}
function side(r:RoomDef,[x,t,b]:Face,inward:1|-1,flag:string):boolean{
 for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
 return r.rows[b+1]?.[x]==='#'&&r.rows[b+1]?.[x+inward]==='#'&&gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===flag;
}
export function coinPair(a:RoomDef,b:RoomDef):CoinBranch|undefined{
 const id=a.id===RUINS_COIN_ROOM?b.id:b.id===RUINS_COIN_ROOM?a.id:undefined;
 return id===MEASURE_PIVOT?'pivot':id===FANN_SCALE_ROOM?'scale':undefined;
}
export function coinLinked(coin:Neighbor,other:Neighbor,branch:CoinBranch):boolean{
 if(!coin||!other||!isAuthoredRuinsCoin(coin)||coin.secret!==true)return false;
 if(branch==='pivot'){
  const a=L.east,b=L.pivot;
  return isAuthoredMeasurePivot(other)&&coin.x*CELL_W+a[0]+1===other.x*CELL_W+b[0]&&coin.y*CELL_H+a[1]===other.y*CELL_H+b[1]&&
   a[2]-a[1]===b[2]-b[1]&&side(coin,a,-1,RUINS_COIN_ENTRY_GATE)&&side(other,b,1,RUINS_COIN_ENTRY_GATE);
 }
 const a=L.scale,b=L.west;
 return authoredScale(other)&&other.x*CELL_W+a[0]+1===coin.x*CELL_W+b[0]&&other.y*CELL_H+a[1]===coin.y*CELL_H+b[1]&&
  a[2]-a[1]===b[2]-b[1]&&side(other,a,-1,RUINS_COIN_EXIT_GATE)&&side(coin,b,1,RUINS_COIN_EXIT_GATE);
}
export function coinCrossing(from:RoomDef,to:RoomDef,branch:CoinBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(coinPair(from,to)!==branch)return false;
 const local=from.id===RUINS_COIN_ROOM;if(!coinLinked(local?from:to,local?to:from,branch))return false;
 const [e,t,b]=local?(branch==='pivot'?L.east:L.west):(branch==='pivot'?L.pivot:L.scale);
 const d=branch==='pivot'?(local?'r':'l'):(local?'l':'r');
 return dir===d&&y>=t&&y<=b&&(x===e||x===e+(d==='r'?1:-1));
}
export function coinGateFace(room:RoomDef,at:readonly[number,number],coin:Neighbor,pivot:Neighbor,scale:Neighbor):boolean|undefined{
 if(room.id===RUINS_COIN_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return coinLinked(room,pivot,'pivot');
 if(room.id===RUINS_COIN_ROOM&&at[0]===L.west[0]&&at[1]===L.west[1])return coinLinked(room,scale,'scale');
 if(room.id===MEASURE_PIVOT&&at[0]===L.pivot[0]&&at[1]===L.pivot[1])return coinLinked(coin,room,'pivot');
 if(room.id===FANN_SCALE_ROOM&&at[0]===L.scale[0]&&at[1]===L.scale[1])return coinLinked(coin,room,'scale');
}
export function coinGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,coin:Neighbor,pivot:Neighbor,scale:Neighbor):boolean|undefined{
 const branch=flag===RUINS_COIN_ENTRY_GATE?'pivot':flag===RUINS_COIN_EXIT_GATE?'scale':undefined;if(!branch)return;
 const face=room.id===RUINS_COIN_ROOM?(branch==='pivot'?L.east:L.west):branch==='pivot'&&room.id===MEASURE_PIVOT?L.pivot:branch==='scale'&&room.id===FANN_SCALE_ROOM?L.scale:undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[1]))return false;
 return coinAllows(branch,s)&&coinGateFace(room,[face[0],face[1]],coin,pivot,scale)===true;
}
export type CoinNeighbors={coin:Neighbor;pivot:Neighbor;scale:Neighbor;workshop:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{
 return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';
}
export function coinCheckpoint(s:Archive,n:CoinNeighbors):string{
 const pivotRoot=s.visited.includes(MEASURE_PIVOT)&&isAuthoredMeasurePivot(n.pivot)&&measurePivotLinked(n.workshop,n.pivot)&&
  [MEASURE.quest,MEASURE.left,MEASURE.right].every(k=>lakeDoorPositive(s.flags[k]));
 const oldScale=scaleCheckpoint(s);
 const scaleRoot=s.visited.includes(FANN_SCALE_ROOM)&&!!n.scale&&authoredScale(n.scale)&&oldScale===FANN_SCALE_ROOM;
 const starts=n.coin?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.coin,L.start);
 if(s.visited.includes(RUINS_COIN_ROOM)&&actual&&((pivotRoot&&coinAllows('pivot',s)&&coinLinked(n.coin,n.pivot,'pivot'))||
   (scaleRoot&&coinDiscovered(s)&&coinLinked(n.coin,n.scale,'scale'))))return RUINS_COIN_ROOM;
 if(pivotRoot)return MEASURE_PIVOT;
 if(scaleRoot)return FANN_SCALE_ROOM;
 if(s.visited.includes(MEASURE_PIVOT)&&lakeDoorPositive(s.flags[MEASURE.quest]))return 'r_measure_workshop';
 return oldScale===FANN_SCALE_ROOM?'k_lift':oldScale;
}
