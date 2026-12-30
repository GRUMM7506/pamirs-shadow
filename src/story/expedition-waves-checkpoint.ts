import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SPOOR_ROOM,isAuthoredSpoor} from '../world/spoor-route';
import {WAVES_GATE,WAVES_LAYOUT,WAVES_ROOM,isAuthoredWaves} from '../world/waves-route';
import {spoorAllowed,spoorCheckpoint,spoorLinked} from './expedition-spoor-checkpoint';
import type {WillowNeighbors} from './expedition-willow-checkpoint';

type Neighbor=RoomDef|undefined;
type Face=readonly [number,number,number];
type Archive=Parameters<typeof spoorCheckpoint>[0];

function face(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  if(gates.length!==1||(gates[0]?.w??1)!==1||gates[0]?.h!==b-t+1||gates[0]?.flag!==WAVES_GATE)return false;
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inward]!=='#')return false;
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return true;
}

export function wavesLinked(waves:Neighbor,spoor:Neighbor):boolean{
  if(!waves||!spoor||!isAuthoredWaves(waves)||!isAuthoredSpoor(spoor))return false;
  const w=WAVES_LAYOUT.spoor.waves,s=WAVES_LAYOUT.spoor.spoor;
  return waves.x*CELL_W+w[0]+1===spoor.x*CELL_W+s[0]&&
    waves.y*CELL_H+w[1]===spoor.y*CELL_H+s[1]&&w[2]-w[1]===s[2]-s[1]&&
    face(waves,w,-1)&&face(spoor,s,1);
}

export function wavesGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>):boolean|undefined{
  if(flag!==WAVES_GATE)return undefined;
  if(isAuthoredWaves(room)&&face(room,WAVES_LAYOUT.spoor.waves,-1))return spoorAllowed(s);
  if(isAuthoredSpoor(room)&&face(room,WAVES_LAYOUT.spoor.spoor,1))return spoorAllowed(s);
  return undefined;
}
export function wavesPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===WAVES_ROOM&&b.id===SPOOR_ROOM||a.id===SPOOR_ROOM&&b.id===WAVES_ROOM;
}
export function wavesCrossing(from:RoomDef,to:RoomDef,dir:'l'|'r'|'u'|'d',y:number):boolean{
  const right=from.id===WAVES_ROOM;
  if(!wavesLinked(right?from:to,right?to:from))return false;
  const [,t,b]=right?WAVES_LAYOUT.spoor.waves:WAVES_LAYOUT.spoor.spoor;
  return dir===(right?'r':'l')&&y>=t&&y<=b;
}

export function wavesCheckpoint(s:Archive,waves:Neighbor,spoor:Neighbor,willow:Neighbor,old:WillowNeighbors):string{
  if(waves&&s.visited.includes(WAVES_ROOM)&&spoorAllowed(s)&&wavesLinked(waves,spoor)&&spoorLinked(spoor,willow)){
    const [x,y]=WAVES_LAYOUT.start,starts=waves.ents?.filter(e=>e.type==='start')??[];
    // The safe archive cushion may be a native one-way where a deliberate drop has its own ladder.
    const floor=waves.rows[y+1]?.[x];
    if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&waves.rows[y]?.[x]==='.'&&
      waves.rows[y-1]?.[x]==='.'&&(floor==='#'||floor==='='))return WAVES_ROOM;
  }
  return spoorCheckpoint(s,spoor,willow,old);
}
