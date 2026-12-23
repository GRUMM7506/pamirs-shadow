import type {SaveData} from '../game/save';
import {BRAKE_ROOM,isAuthoredBrake} from '../world/brake-route';
import {EAGLE_NEST_ROOM,isAuthoredEagleNest} from '../world/expedition-eagle-nest';
import {LOW_BRAKE_GATE,LOW_EAGLE_GATE,LOW_LAYOUT,LOW_ROOM,LOW_VANE_GATE,isAuthoredLow} from '../world/low-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {VANE_ROOM,isAuthoredVane} from '../world/vane-route';
import {dryingBrakeCheckpoint} from './expedition-drying-brake-checkpoint';
import {shepherdVaneAllowed,shepherdVaneCheckpoint} from './expedition-shepherd-vane-checkpoint';

type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'bosses'|'visited'|'saveId'>;
type Neighbor=RoomDef|undefined;
type Face=readonly [number,number,number];
type Branch='brake'|'vane'|'eagle';
type Dir='u'|'d'|'r'|'l';
export type LowRooms=Readonly<{brake:Neighbor;vane:Neighbor;eagle:Neighbor;ribs:Neighbor;drying:Neighbor;drive:Neighbor}>;

const branches=['brake','vane','eagle'] as const;
const ids={brake:BRAKE_ROOM,vane:VANE_ROOM,eagle:EAGLE_NEST_ROOM} as const;
const tags={brake:LOW_BRAKE_GATE,vane:LOW_VANE_GATE,eagle:LOW_EAGLE_GATE} as const;
const authored={brake:isAuthoredBrake,vane:isAuthoredVane,eagle:isAuthoredEagleNest};

export const nestLedgeAllowed=shepherdVaneAllowed;

function onNeighbor(branch:Branch):Face{
  switch(branch){
    case 'brake':return LOW_LAYOUT.brake.brake;
    case 'vane':return LOW_LAYOUT.vane.vane;
    case 'eagle':return LOW_LAYOUT.eagle.eagle;
  }
}
function aperture(room:RoomDef,[left,right,y]:Face,upper:boolean,tag:string):boolean{
  for(let x=left;x<=right;x++){
    const inward=room.rows[y+(upper?-1:1)]?.[x];
    if(room.rows[y]?.[x]!=='.'||(inward!=='.'&&!(upper&&inward==='=')))return false;
  }
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===left&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===right-left+1&&gates[0]?.h===1&&gates[0]?.flag===tag;
}

export function nestLedgeLinked(low:Neighbor,other:Neighbor,branch:Branch):boolean{
  if(!low||!other||!isAuthoredLow(low)||!authored[branch](other))return false;
  const upper=branch==='eagle'?low:other,lower=branch==='eagle'?other:low;
  const top=branch==='eagle'?LOW_LAYOUT.eagle.low:onNeighbor(branch);
  const bottom=branch==='eagle'?onNeighbor(branch):LOW_LAYOUT[branch].low;
  return upper.x*CELL_W+top[0]===lower.x*CELL_W+bottom[0]&&top[1]-top[0]===bottom[1]-bottom[0]&&
    upper.y*CELL_H+top[2]+1===lower.y*CELL_H+bottom[2]&&aperture(upper,top,true,tags[branch])&&aperture(lower,bottom,false,tags[branch]);
}

export function nestLedgePair(a:RoomDef,b:RoomDef):Branch|undefined{
  const other=a.id===LOW_ROOM?b:b.id===LOW_ROOM?a:undefined;
  return branches.find(k=>ids[k]===other?.id);
}

export function nestLedgeCrossing(from:RoomDef,to:RoomDef,branch:Branch,dir:Dir,x:number):boolean{
  const local=from.id===LOW_ROOM;
  if(!nestLedgeLinked(local?from:to,local?to:from,branch))return false;
  const [l,r]=local?LOW_LAYOUT[branch].low:onNeighbor(branch);
  return dir===((branch==='eagle')===local?'d':'u')&&x>=l&&x<=r;
}

export function nestLedgeGateProof(room:RoomDef,flag:string,s:Progress):boolean|undefined{
  return branches.some(k=>tags[k]===flag&&(isAuthoredLow(room)||authored[k](room)))?nestLedgeAllowed(s):undefined;
}

function dryStart(room:RoomDef,expected?:readonly [number,number]):boolean{
  const starts=room.ents?.filter(e=>e.type==='start')??[],start=starts[0];
  if(starts.length!==1||!start||expected&&(start.x!==expected[0]||start.y!==expected[1]))return false;
  const {x,y}=start;
  return room.rows[y+1]?.[x]==='#'&&room.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.';
}

export function nestLedgeCheckpoint(s:Archive,low:Neighbor,old:LowRooms):string{
  const {ribs,vane,brake,eagle,drying,drive}=old;
  if(low&&s.visited.includes(LOW_ROOM)&&nestLedgeAllowed(s)&&dryStart(low,LOW_LAYOUT.start)&&
    branches.some(k=>nestLedgeLinked(low,old[k],k)))return LOW_ROOM;
  // Check known old independent returns; the red lamp is not used here.
  if(eagle&&isAuthoredEagleNest(eagle)&&s.visited.includes(EAGLE_NEST_ROOM)&&dryStart(eagle))return EAGLE_NEST_ROOM;
  const oldVane=shepherdVaneCheckpoint(s,vane,ribs);
  if(oldVane===VANE_ROOM)return oldVane;
  return dryingBrakeCheckpoint(s,brake,ribs,drying,drive);
}
