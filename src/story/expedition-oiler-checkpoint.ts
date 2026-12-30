import type {SaveData} from '../game/save';
import {FANN_SALT_LIFT_BRAKE,FANN_SALT_LIFT_ROOM,SALT_LIFT_LAYOUT,isAuthoredFannSaltLift,saltLiftCheckpoint} from '../world/fann-salt-lift';
import {OILER_LAYOUT,OILER_ROOM,isAuthoredOiler} from '../world/oiler-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {oilerRepaired} from './expedition-oiler';

/** Require reciprocal owned atlas cells, open dry mouths and no local shutter. */
export function oilerLinked(lift:RoomDef|undefined,oiler:RoomDef|undefined):boolean {
  if(!lift||!oiler||!isAuthoredFannSaltLift(lift)||!isAuthoredOiler(oiler))return false;
  const [al,ar,ay]=OILER_LAYOUT.lift.lift,[ol,orr,oy]=OILER_LAYOUT.lift.oiler;
  if(lift.x*CELL_W+al!==oiler.x*CELL_W+ol||lift.y*CELL_H+ay+1!==oiler.y*CELL_H+oy||ar-al!==orr-ol)return false;
  for(const [room,l,r,y,inward] of [[lift,al,ar,ay,-1],[oiler,ol,orr,oy,1]] as const){
    for(let x=l;x<=r;x++){
      const approach=room.rows[y+inward]?.[x];
      if(room.rows[y]?.[x]!=='.'||approach!=='.'&&!(room===lift&&approach==='='))return false;
      if(room===lift&&room.rows[y-2]?.[x]!=='.')return false;
    }
    if(room.ents?.some(e=>e.type==='gate'&&e.x<=r&&e.x+Number(e.w??1)>l&&e.y<=y&&e.y+Number(e.h??1)>y))return false;
  }
  return true;
}

function hasUpperCall(lift:RoomDef):boolean {
  const floor=SALT_LIFT_LAYOUT.docks[2],[x,y]=OILER_LAYOUT.returnCall;
  const calls=lift.ents?.filter(e=>e.type==='fannSaltCall'&&e.x===x&&e.y===y&&e.dock===2&&!e.brake)??[];
  const call=calls[0];
  const support=call&&lift.rows[floor]?.[call.x];
  return calls.length===1&&!!call&&call.y===floor-1&&(support==='#'||support==='=')&&lift.rows[call.y]?.[call.x]==='.'&&
    !!lift.ents?.some(e=>e.type==='fannSaltCage'&&e.x===SALT_LIFT_LAYOUT.rail[0]&&e.y===SALT_LIFT_LAYOUT.docks[0]);
}

export function oilerCheckpointReady(s:Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'>,
  oiler:RoomDef|undefined,lift:RoomDef|undefined):boolean{
  if(!oiler||!lift||!oilerLinked(lift,oiler)||!hasUpperCall(lift)||
    !(s.visited.includes(OILER_ROOM)||oilerRepaired(s.flags))||saltLiftCheckpoint(s)!==FANN_SALT_LIFT_ROOM)return false;
  // The passage itself is ungated: this condition only prevents loading a
  // broken archive above a cage whose upper call will not work yet.
  const brake:unknown=s.flags[FANN_SALT_LIFT_BRAKE];
  if(brake!==true&&(typeof brake!=='number'||!Number.isFinite(brake)||brake<=0))return false;
  const [x,y]=OILER_LAYOUT.start,starts=oiler.ents?.filter(e=>e.type==='start');
  return starts?.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&oiler.rows[y+1]?.[x]==='#'&&
    oiler.rows[y]?.[x]==='.'&&oiler.rows[y-1]?.[x]==='.';
}
