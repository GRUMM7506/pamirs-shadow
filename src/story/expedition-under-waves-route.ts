import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {RETAKE_ROOM,isAuthoredRetake} from '../world/retake-route';
import {UNDER_WAVES_ROOM,UNDER_WAVES_GATE,UNDER_WAVES_LAYOUT as L,isAuthoredUnderWaves} from '../world/under-waves-route';
import {retakeCheckpoint,retakeCheckpointFallback} from './expedition-retake-route';
import {chalkAllows} from './expedition-chalk-route';
type Progress=Pick<SaveData,'abilities'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'bosses'|'visited'|'collected'>;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
type Neighbors={retake?:RoomDef;chalk?:RoomDef;stage?:RoomDef;hall?:RoomDef;frame?:RoomDef;drop?:RoomDef;roots?:RoomDef};
export function underWavesAllows(s:Progress):boolean{return chalkAllows(s);}
export function underWavesPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===RETAKE_ROOM&&b.id===UNDER_WAVES_ROOM||b.id===RETAKE_ROOM&&a.id===UNDER_WAVES_ROOM;
}
function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===r-l+1&&gates[0]?.h===1&&gates[0]?.flag===UNDER_WAVES_GATE;
}
export function underWavesLinked(retake?:RoomDef,waves?:RoomDef):boolean{
  if(!retake||!waves||!retake.secret||!waves.secret||!isAuthoredRetake(retake)||!isAuthoredUnderWaves(waves))return false;
  const r=L.retake,w=L.waves;
  return retake.x*CELL_W+r[0]===waves.x*CELL_W+w[0]&&retake.y*CELL_H+r[2]+1===waves.y*CELL_H+w[2]&&
    r[1]-r[0]===w[1]-w[0]&&hatch(retake,r,-1)&&hatch(waves,w,1);
}
export function underWavesCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!underWavesPair(from,to))return false;
  const leaving=from.id===UNDER_WAVES_ROOM;
  if(!underWavesLinked(leaving?to:from,leaving?from:to))return false;
  const [l,r,e]=leaving?L.waves:L.retake;
  return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(leaving?-1:1));
}
export function underWavesGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==UNDER_WAVES_GATE)return;
  const match=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(isAuthoredRetake(room)&&match(L.retake))return !!room.secret&&underWavesAllows(s)&&hatch(room,L.retake,-1);
  if(isAuthoredUnderWaves(room)&&match(L.waves))return !!room.secret&&underWavesAllows(s)&&hatch(room,L.waves,1);
  return undefined;
}
export function underWavesCheckpoint(s:Archive,waves:RoomDef|undefined,n:Neighbors):Stand|undefined{
  if(!waves||!s.visited.includes(UNDER_WAVES_ROOM)||!underWavesAllows(s)||!underWavesLinked(n.retake,waves)||
    !retakeCheckpoint(s,n.retake,n))return;
  const [x,y]=L.start,starts=waves.ents?.filter(e=>e.type==='start')??[];
  if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&waves.rows[y-1]?.[x]==='.'&&waves.rows[y]?.[x]==='.'&&waves.rows[y+1]?.[x]==='#')return L.start;
  return undefined;
}
export function underWavesCheckpointFallback(s:Archive,prior:RoomDef|undefined,n:Neighbors):string{
  if(prior&&prior.id!==UNDER_WAVES_ROOM&&prior.id!==RETAKE_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))
    return retakeCheckpointFallback(s,prior,n.retake,n);
  if(retakeCheckpoint(s,n.retake,n))return RETAKE_ROOM;
  return retakeCheckpointFallback(s,undefined,n.retake,n);
}
