import type {SaveData} from '../game/save';
import {BRAKE_CANYON_GATE,BRAKE_DRYING_GATE,BRAKE_LAYOUT,BRAKE_ROOM,isAuthoredBrake} from '../world/brake-route';
import {AVALANCHE_RIBS_ROOM,avalancheRibsCheckpoint,isAuthoredAvalancheRibs} from '../world/expedition-avalanche-ribs';
import {MILL_COUNTERWEIGHT_CLUTCH} from '../world/expedition-mill-counterweight';
import {MILL_DRIVE_BRAKE} from '../world/expedition-mill-drive';
import {MILL_DRYING_LAYOUT,MILL_DRYING_ROOM,isAuthoredMillDrying,millDryingLinked} from '../world/expedition-mill-drying';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {UPPER_BEACON} from '../world/varzob-cliff';

type Neighbor=RoomDef|undefined;
type Face=readonly [number,number,number];
type BrakeSave=Pick<SaveData,'flags'|'abilities'|'bosses'|'visited'|'saveId'>;
export type BrakeBranch='ribs'|'drying';

const positive=(v:unknown):boolean=>v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
export function dryingBrakeAllows(branch:BrakeBranch,s:Pick<SaveData,'flags'|'abilities'>):boolean{
  return branch==='ribs'?s.abilities.includes('swim')&&positive(s.flags[UPPER_BEACON]):
    s.abilities.includes('double')&&positive(s.flags[MILL_DRIVE_BRAKE])&&positive(s.flags[MILL_COUNTERWEIGHT_CLUTCH]);
}

function gate(room:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const found=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return found.length===1&&(found[0]?.w??1)===w&&found[0]?.h===h&&found[0]?.flag===flag;
}

function vertical(upper:RoomDef,[ux,ur,uy]:Face,lower:RoomDef,[lx,lr,ly]:Face):boolean{
  if(upper.x*CELL_W+ux!==lower.x*CELL_W+lx||upper.y*CELL_H+uy+1!==lower.y*CELL_H+ly||ur-ux!==lr-lx)return false;
  for(const [d,x,end,y,inward] of [[upper,ux,ur,uy,-1],[lower,lx,lr,ly,1]] as const){
    for(let i=x;i<=end;i++){
      const face=d.rows[y]?.[i],inside=d.rows[y+inward]?.[i];
      if(face!=='.'&&!(d===upper&&face==='='))return false;
      if(inside!=='.'&&inside!=='=')return false;
    }
    if(!gate(d,x,y,end-x+1,1,BRAKE_CANYON_GATE))return false;
  }
  return true;
}

function horizontal(left:RoomDef,[lx,lt,lb]:Face,right:RoomDef,[rx,rt,rb]:Face):boolean{
  if(left.x*CELL_W+lx+1!==right.x*CELL_W+rx||left.y*CELL_H+lt!==right.y*CELL_H+rt||lb-lt!==rb-rt)return false;
  for(const [d,x,t,b] of [[left,lx,lt,lb],[right,rx,rt,rb]] as const){
    for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.')return false;
    const floor=d.rows[b+1]?.[x];
    if(floor!=='#'&&floor!=='=')return false;
    if(!gate(d,x,t,1,b-t+1,BRAKE_DRYING_GATE))return false;
  }
  return true;
}

export function dryingBrakeLinked(brake:Neighbor,neighbor:Neighbor,branch:BrakeBranch):boolean{
  if(!brake||!neighbor||!isAuthoredBrake(brake))return false;
  return branch==='ribs'?isAuthoredAvalancheRibs(neighbor)&&vertical(neighbor,BRAKE_LAYOUT.ribs.ribs,brake,BRAKE_LAYOUT.ribs.brake)
    :isAuthoredMillDrying(neighbor)&&horizontal(neighbor,BRAKE_LAYOUT.drying.drying,brake,BRAKE_LAYOUT.drying.brake);
}

function nativeDryStart(room:Neighbor,expected?:readonly [number,number]):boolean{
  const starts=room?.ents?.filter(e=>e.type==='start')??[];
  const start=starts[0];
  if(starts.length!==1||!start||!room||expected&&(start.x!==expected[0]||start.y!==expected[1]))return false;
  const {x,y}=start,floor=room.rows[y+1]?.[x];
  return (floor==='#'||floor==='=')&&room.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.';
}

export function dryingBrakeCheckpoint(s:BrakeSave,brake:Neighbor,ribs:Neighbor,drying:Neighbor,drive:Neighbor):string{
  const known=(id:string)=>s.visited.includes(id);
  const dryingProof=dryingBrakeAllows('drying',s)&&millDryingLinked(drive,drying);
  if(known(BRAKE_ROOM)&&brake&&isAuthoredBrake(brake)&&nativeDryStart(brake,BRAKE_LAYOUT.start)&&
    (dryingBrakeAllows('ribs',s)&&dryingBrakeLinked(brake,ribs,'ribs')||
      dryingProof&&dryingBrakeLinked(brake,drying,'drying')))return BRAKE_ROOM;
  if(known(MILL_DRYING_ROOM)&&dryingProof&&nativeDryStart(drying,MILL_DRYING_LAYOUT.start))return MILL_DRYING_ROOM;
  if(known(AVALANCHE_RIBS_ROOM)&&ribs&&isAuthoredAvalancheRibs(ribs)&&
    avalancheRibsCheckpoint(s)===AVALANCHE_RIBS_ROOM&&nativeDryStart(ribs))return AVALANCHE_RIBS_ROOM;
  for(const earlier of ['l_cave','v_camp','v_foot'])if(known(earlier)||s.saveId===earlier)return earlier;
  return 'c_roof';
}

export function dryingBrakePair(a:RoomDef,b:RoomDef):BrakeBranch|undefined{
  const other=a.id===BRAKE_ROOM?b:b.id===BRAKE_ROOM?a:undefined;
  return other?.id===AVALANCHE_RIBS_ROOM?'ribs':other?.id===MILL_DRYING_ROOM?'drying':undefined;
}

export function dryingBrakeCrossing(from:RoomDef,to:RoomDef,branch:BrakeBranch,dir:'l'|'r'|'u'|'d',x:number,y:number):boolean{
  const local=from.id===BRAKE_ROOM;
  if(!dryingBrakeLinked(local?from:to,local?to:from,branch))return false;
  if(branch==='ribs'){
    const [a,b]=local?BRAKE_LAYOUT.ribs.brake:BRAKE_LAYOUT.ribs.ribs;
    return dir===(local?'u':'d')&&x>=a&&x<=b;
  }
  const [,a,b]=local?BRAKE_LAYOUT.drying.brake:BRAKE_LAYOUT.drying.drying;
  return dir===(local?'l':'r')&&y>=a&&y<=b;
}

export function dryingBrakeGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'flags'|'abilities'>):boolean|undefined{
  if(flag===BRAKE_CANYON_GATE&&(isAuthoredBrake(room)||isAuthoredAvalancheRibs(room)))return dryingBrakeAllows('ribs',s);
  if(flag===BRAKE_DRYING_GATE&&(isAuthoredBrake(room)||isAuthoredMillDrying(room)))return dryingBrakeAllows('drying',s);
  return undefined;
}
