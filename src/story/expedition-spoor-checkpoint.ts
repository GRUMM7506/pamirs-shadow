import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SPOOR_GATE,SPOOR_LAYOUT,SPOOR_ROOM,isAuthoredSpoor} from '../world/spoor-route';
import {WILLOW_ROOM,isAuthoredWillow} from '../world/willow-route';
import {willowAllowed,willowCheckpoint,type WillowNeighbors} from './expedition-willow-checkpoint';

type Neighbor=RoomDef|undefined;
type Face=readonly [number,number,number];
type Archive=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>;
export const spoorAllowed=willowAllowed;

function face(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  if(gates.length!==1||(gates[0]?.w??1)!==1||gates[0]?.h!==b-t+1||gates[0]?.flag!==SPOOR_GATE)return false;
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inward]!=='#')return false;
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return true;
}

export function spoorLinked(spoor:Neighbor,willow:Neighbor):boolean{
  if(!spoor||!willow||!isAuthoredSpoor(spoor)||!isAuthoredWillow(willow))return false;
  const w=SPOOR_LAYOUT.willow.willow,s=SPOOR_LAYOUT.willow.spoor;
  return spoor.x*CELL_W+s[0]+1===willow.x*CELL_W+w[0]&&
    spoor.y*CELL_H+s[1]===willow.y*CELL_H+w[1]&&s[2]-s[1]===w[2]-w[1]&&
    face(spoor,s,-1)&&face(willow,w,1);
}

export function spoorGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>):boolean|undefined{
  if(flag!==SPOOR_GATE)return undefined;
  if(isAuthoredSpoor(room)&&face(room,SPOOR_LAYOUT.willow.spoor,-1))return spoorAllowed(s);
  if(isAuthoredWillow(room)&&face(room,SPOOR_LAYOUT.willow.willow,1))return spoorAllowed(s);
  return undefined;
}
export function spoorPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===SPOOR_ROOM&&b.id===WILLOW_ROOM||a.id===WILLOW_ROOM&&b.id===SPOOR_ROOM;
}
export function spoorCrossing(from:RoomDef,to:RoomDef,dir:'l'|'r'|'u'|'d',y:number):boolean{
  const right=from.id===SPOOR_ROOM;
  if(!spoorLinked(right?from:to,right?to:from))return false;
  const [,t,b]=right?SPOOR_LAYOUT.willow.spoor:SPOOR_LAYOUT.willow.willow;
  return dir===(right?'r':'l')&&y>=t&&y<=b;
}

export function spoorCheckpoint(s:Archive,spoor:Neighbor,willow:Neighbor,old:WillowNeighbors):string{
  if(spoor&&s.visited.includes(SPOOR_ROOM)&&spoorAllowed(s)&&spoorLinked(spoor,willow)){
    const [x,y]=SPOOR_LAYOUT.start,starts=spoor.ents?.filter(e=>e.type==='start')??[];
    if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&spoor.rows[y]?.[x]==='.'&&
      spoor.rows[y-1]?.[x]==='.'&&spoor.rows[y+1]?.[x]==='#')return SPOOR_ROOM;
  }
  return willowCheckpoint(s,willow,old);
}
