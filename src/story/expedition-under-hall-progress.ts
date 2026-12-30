import type {SaveData} from '../game/save';
import type {RoomDef} from '../world/room';
import {CELL_H} from '../world/room';
import {UNDER_DROP_LAYOUT,UNDER_DROP_ROOM,isAuthoredUnderDrop} from '../world/under-drop-route';
import {UNDER_HALL_LAYOUT,UNDER_HALL_PURSE,UNDER_HALL_ROOM,isAuthoredUnderHall} from '../world/under-hall-route';
import {underDropCheckpoint,underDropSeamKey} from './expedition-under-drop-receipt';

export function isUnderHallPair(a:string,b:string):boolean {
  return a===UNDER_DROP_ROOM&&b===UNDER_HALL_ROOM||a===UNDER_HALL_ROOM&&b===UNDER_DROP_ROOM;
}

export function underHallLinked(hall:RoomDef|undefined,drop:RoomDef|undefined):boolean {
  if(!hall||!drop||!hall.secret||!drop.secret||!isAuthoredUnderHall(hall)||!isAuthoredUnderDrop(drop)||drop.x+drop.w!==hall.x)return false;
  const [x,top,bottom]=UNDER_DROP_LAYOUT.hall,offset=(drop.y-hall.y)*CELL_H;
  for(let y=top;y<=bottom;y++){
    if(drop.rows[y]?.[x]!=='.'||hall.rows[y+offset]?.[0]!=='.')return false;
  }
  return true;
}

function underHallRestReady(hall:RoomDef|undefined):boolean {
  if(!hall)return false;
  const [x,y]=UNDER_HALL_LAYOUT.save;
  // Includes the left tile under the actual native 10px seated shift.
  const stops=hall.ents?.filter(e=>e.type==='save'),stop=stops?.[0];
  return stops?.length===1&&!!stop&&stop.x===x&&stop.y===y&&(stop.id===undefined||stop.id===UNDER_HALL_ROOM)&&
    [x-1,x].every(tx=>hall.rows[y+1]?.[tx]==='#'&&hall.rows[y]?.[tx]==='.'&&hall.rows[y-1]?.[tx]==='.');
}

export function underHallTravelReady(visited:readonly string[],hall:RoomDef|undefined,drop:RoomDef|undefined):boolean {
  return visited.includes(UNDER_HALL_ROOM)&&underHallLinked(hall,drop)&&underHallRestReady(hall);
}

export function underHallCheckpoint(s:Pick<SaveData,'flags'|'visited'|'collected'>,
  hall:RoomDef|undefined,drop:RoomDef|undefined,roots:RoomDef|undefined):string {
  if(underHallLinked(hall,drop)&&underHallRestReady(hall)&&(s.visited.includes(UNDER_HALL_ROOM)||s.collected.includes(UNDER_HALL_PURSE)))return UNDER_HALL_ROOM;
  return underDropCheckpoint(s,underDropSeamKey(roots,drop));
}
