import type {SaveData} from '../game/save';
import {FANN_TRAIL} from '../world/fann-trail';
import {RESONANCE_LIFT_LAYOUT,RESONANCE_LIFT_ROOM,isAuthoredResonanceLift} from '../world/resonance-lift-route';
import {CELL_H,type RoomDef} from '../world/room';
import {isAuthoredTrailMirror} from '../world/trail-mirror-ray';

export function resonanceLiftLinked(lift:RoomDef|undefined,mirror:RoomDef|undefined):boolean {
  if(!lift||!mirror||!isAuthoredResonanceLift(lift)||!isAuthoredTrailMirror(mirror)||lift.x+lift.w!==mirror.x)return false;
  const [x,top,bottom]=RESONANCE_LIFT_LAYOUT.mirror,offset=(mirror.y-lift.y)*CELL_H;
  if(lift.rows[bottom+1]?.[x]!=='#'||mirror.rows[bottom+1-offset]?.[0]!=='#')return false;
  for(let y=top;y<=bottom;y++)if(lift.rows[y]?.[x]!=='.'||mirror.rows[y-offset]?.[0]!=='.')return false;
  return true;
}

export function resonanceLiftCheckpointReady(s:Pick<SaveData,'flags'|'visited'>,
  lift:RoomDef|undefined,mirror:RoomDef|undefined):boolean {
  if(!s.visited.includes(RESONANCE_LIFT_ROOM)||![FANN_TRAIL.quest,FANN_TRAIL.chalk,FANN_TRAIL.rim].every(k=>(s.flags[k]??0)>0)||
    !lift||!resonanceLiftLinked(lift,mirror))return false;
  const [x,y]=RESONANCE_LIFT_LAYOUT.start;
  const starts=lift.ents?.filter(e=>e.type==='start');
  return starts?.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&lift.rows[y+1]?.[x]==='#'&&
    lift.rows[y]?.[x]==='.'&&lift.rows[y-1]?.[x]==='.';
}
