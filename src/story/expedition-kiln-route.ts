import type {SaveData} from '../game/save';
import {WATER_GAUGE_ROOM,isAuthoredWaterGauge,waterGaugeCheckpoint} from '../world/expedition-water-gauge';
import {KILN_GATE,KILN_LAYOUT as L,KILN_ROOM,isAuthoredKiln} from '../world/kiln-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';

type Progress=Pick<SaveData,'abilities'>;
type Archive=Parameters<typeof waterGaugeCheckpoint>[0]&Pick<SaveData,'abilities'|'visited'>;
type Face=readonly [number,number,number];

export function kilnAllows(s:Progress):boolean{return s.abilities.includes('light');}

function face(room:RoomDef,[x,top,bottom]:Face,inside:1|-1):boolean{
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  if(room.rows[bottom+1]?.[x]!=='#'||room.rows[bottom+1]?.[x+inside]!=='#')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===top)??[];
  return gates.length===1&&gates[0]?.w===1&&gates[0]?.h===bottom-top+1&&gates[0]?.flag===KILN_GATE;
}

export function kilnLinked(kiln?:RoomDef,gauge?:RoomDef):boolean{
  if(!kiln||!gauge||!isAuthoredKiln(kiln)||!isAuthoredWaterGauge(gauge))return false;
  const k=L.gauge.kiln,g=L.gauge.gauge;
  return kiln.x*CELL_W+k[0]+1===gauge.x*CELL_W+g[0]&&kiln.y*CELL_H+k[1]===gauge.y*CELL_H+g[1]&&
    k[2]-k[1]===g[2]-g[1]&&face(kiln,k,-1)&&face(gauge,g,1);
}

export function kilnGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly [number,number]):boolean|undefined{
  if(flag!==KILN_GATE)return;
  const k=isAuthoredKiln(room),g=isAuthoredWaterGauge(room);
  if(!k&&!g)return;
  const seam=k?L.gauge.kiln:L.gauge.gauge;
  if(at&&(at[0]!==seam[0]||at[1]!==seam[1]))return;
  return kilnAllows(s)&&face(room,seam,k?-1:1);
}

export function kilnPair(from:RoomDef,to:RoomDef):boolean{
  return from.id===KILN_ROOM&&to.id===WATER_GAUGE_ROOM||from.id===WATER_GAUGE_ROOM&&to.id===KILN_ROOM;
}

export function kilnCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',y:number):boolean{
  const leaving=from.id===KILN_ROOM;
  if(!kilnLinked(leaving?from:to,leaving?to:from))return false;
  const [,top,bottom]=leaving?L.gauge.kiln:L.gauge.gauge;
  return dir===(leaving?'r':'l')&&y>=top&&y<=bottom;
}

export function kilnCheckpointReady(s:Archive,kiln?:RoomDef,gauge?:RoomDef):boolean{
  if(!kiln||!s.visited.includes(KILN_ROOM)||!kilnAllows(s)||waterGaugeCheckpoint(s)!==WATER_GAUGE_ROOM||
    !kilnLinked(kiln,gauge))return false;
  const [x,y]=L.start,starts=kiln.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&
    kiln.rows[y-1]?.[x]==='.'&&kiln.rows[y]?.[x]==='.'&&kiln.rows[y+1]?.[x]==='#';
}

export function kilnCheckpointFallback(s:Archive,prior?:RoomDef):string{
  if(prior&&prior.id!==KILN_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return waterGaugeCheckpoint(s);
}
