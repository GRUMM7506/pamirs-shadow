import type {SaveData} from '../game/save';
import {AVALANCHE_RIBS_ROOM,avalancheRibsCheckpoint,isAuthoredAvalancheRibs} from '../world/expedition-avalanche-ribs';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {UPPER_BEACON} from '../world/varzob-cliff';
import {VANE_LAYOUT,VANE_RIBS_GATE,VANE_ROOM,isAuthoredVane} from '../world/vane-route';

type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'bosses'|'visited'|'saveId'>;

export function shepherdVaneAllowed(s:Progress):boolean{
  const beacon:unknown=s.flags[UPPER_BEACON];
  return s.abilities.includes('swim')&&(beacon===true||typeof beacon==='number'&&Number.isFinite(beacon)&&beacon>0);
}

export function shepherdVaneLinked(vane:RoomDef|undefined,ribs:RoomDef|undefined):boolean{
  if(!vane||!ribs||!isAuthoredVane(vane)||!isAuthoredAvalancheRibs(ribs))return false;
  const [rx,re,ry]=VANE_LAYOUT.ribs.ribs,[vx,ve,vy]=VANE_LAYOUT.ribs.vane;
  if(ribs.x*CELL_W+rx!==vane.x*CELL_W+vx||ribs.y*CELL_H+ry+1!==vane.y*CELL_H+vy||re-rx!==ve-vx)return false;
  for(const [room,left,right,y,inward] of [[ribs,rx,re,ry,-1],[vane,vx,ve,vy,1]] as const){
    for(let x=left;x<=right;x++)
      if(room.rows[y]?.[x]!=='.'||room.rows[y+inward]?.[x]!=='.')return false;
    const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===left&&e.y===y)??[];
    if(gates.length!==1||gates[0]?.w!==right-left+1||gates[0]?.h!==1||gates[0]?.flag!==VANE_RIBS_GATE)return false;
  }
  return true;
}

export function shepherdVanePair(a:RoomDef,b:RoomDef):boolean{
  return a.id===VANE_ROOM&&b.id===AVALANCHE_RIBS_ROOM||b.id===VANE_ROOM&&a.id===AVALANCHE_RIBS_ROOM;
}

export function shepherdVaneCrossing(from:RoomDef,to:RoomDef,dir:'l'|'r'|'u'|'d',x:number):boolean{
  const reverse=from.id===VANE_ROOM;
  if(!shepherdVaneLinked(reverse?from:to,reverse?to:from))return false;
  const [l,r]=reverse?VANE_LAYOUT.ribs.vane:VANE_LAYOUT.ribs.ribs;
  return dir===(reverse?'u':'d')&&x>=l&&x<=r;
}

export function shepherdVaneGateProof(room:RoomDef,flag:string,s:Progress):boolean|undefined{
  return flag===VANE_RIBS_GATE&&(isAuthoredVane(room)||isAuthoredAvalancheRibs(room))?shepherdVaneAllowed(s):undefined;
}

function dryStart(room:RoomDef,expected?:readonly [number,number]):boolean{
  const starts=room.ents?.filter(e=>e.type==='start')??[],start=starts[0];
  if(starts.length!==1||!start||expected&&(start.x!==expected[0]||start.y!==expected[1]))return false;
  const {x,y}=start;
  return room.rows[y+1]?.[x]==='#'&&room.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.';
}

export function shepherdVaneCheckpoint(s:Archive,vane:RoomDef|undefined,ribs:RoomDef|undefined):string{
  if(vane&&s.visited.includes(VANE_ROOM)&&shepherdVaneAllowed(s)&&shepherdVaneLinked(vane,ribs)&&dryStart(vane,VANE_LAYOUT.start))return VANE_ROOM;
  if(ribs&&isAuthoredAvalancheRibs(ribs)&&s.visited.includes(AVALANCHE_RIBS_ROOM)&&
    avalancheRibsCheckpoint(s)===AVALANCHE_RIBS_ROOM&&dryStart(ribs))return AVALANCHE_RIBS_ROOM;
  for(const earlier of ['l_cave','v_camp','v_foot'])if(s.visited.includes(earlier)||s.saveId===earlier)return earlier;
  return 'c_roof';
}
