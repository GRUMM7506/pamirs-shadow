import type {SaveData} from '../game/save';
import {CELL_H,type RoomDef} from '../world/room';
import {UNDER_HALL_LAYOUT,UNDER_HALL_ROOM,isAuthoredUnderHall} from '../world/under-hall-route';
import {UNDER_STAGE_LAYOUT,UNDER_STAGE_ROOM,isAuthoredUnderStage} from '../world/under-stage-route';
import {underHallCheckpoint} from './expedition-under-hall-progress';
import {underStageWon} from './expedition-under-stage';

export function isUnderStagePair(a:string,b:string):boolean {
  return a===UNDER_HALL_ROOM&&b===UNDER_STAGE_ROOM||a===UNDER_STAGE_ROOM&&b===UNDER_HALL_ROOM;
}

export function underStageLinked(stage:RoomDef|undefined,hall:RoomDef|undefined):boolean {
  if(!stage||!hall||!stage.secret||!hall.secret||!isAuthoredUnderStage(stage)||!isAuthoredUnderHall(hall)||hall.x+hall.w!==stage.x)return false;
  const [sx,top,bottom]=UNDER_STAGE_LAYOUT.hall,[hx]=UNDER_HALL_LAYOUT.stage,offset=(stage.y-hall.y)*CELL_H;
  if(stage.rows[bottom+1]?.[sx]!=='#'||hall.rows[bottom+1+offset]?.[hx]!=='#')return false;
  for(let y=top;y<=bottom;y++)if(stage.rows[y]?.[sx]!=='.'||hall.rows[y+offset]?.[hx]!=='.')return false;
  return true;
}

export function underStageCheckpoint(s:Pick<SaveData,'flags'|'visited'|'collected'|'bosses'>,
  stage:RoomDef|undefined,hall:RoomDef|undefined,drop:RoomDef|undefined,roots:RoomDef|undefined):string {
  if(stage&&underStageLinked(stage,hall)&&(s.visited.includes(UNDER_STAGE_ROOM)||underStageWon(s))){
    const [x,y]=UNDER_STAGE_LAYOUT.start;
    const starts=stage.ents?.filter(e=>e.type==='start');
    if(starts?.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&stage.rows[y+1]?.[x]==='#'&&
      stage.rows[y]?.[x]==='.'&&stage.rows[y-1]?.[x]==='.')return UNDER_STAGE_ROOM;
  }
  return underHallCheckpoint(s,hall,drop,roots);
}
