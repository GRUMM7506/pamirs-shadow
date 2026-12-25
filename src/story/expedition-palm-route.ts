import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {THRESHOLD} from '../world/panjakent-threshold';
import {FRESCO_HALL_ROOM} from '../world/expedition-frescoes';
import {isAuthoredFrescoHall} from './expedition-fresco';
import {RUINS_PALM_ROOM,RUINS_PALM_ENTRY_GATE,RUINS_PALM_EXIT_GATE,RUINS_PALM_LAYOUT as L,isAuthoredRuinsPalm} from '../world/palm-route';
import {lakeDoorPositive} from './expedition-lake-door-route';

export const PALM_SHRINE_ROOM='r_shrine';
export const PALM_DISCOVERY=RUINS_PALM_EXIT_GATE;
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'>;
export type PalmBranch='shrine'|'hall';
export function palmDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[PALM_DISCOVERY]===1;}
export function palmAllows(branch:PalmBranch,s:Progress):boolean{return branch==='shrine'?s.abilities.includes('light'):palmDiscovered(s);}
export function isPalmShrine(r:RoomDef):boolean{return r.id===PALM_SHRINE_ROOM&&r.x===-17&&r.y===3&&r.w===2&&r.h===2&&r.footprint?.join('/')==='11/01';}
function gate(r:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
 return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===flag;
}
function side(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
 for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
 return r.rows[b+1]?.[x]==='#'&&r.rows[b+1]?.[x+inward]==='#'&&gate(r,x,t,1,b-t+1,RUINS_PALM_ENTRY_GATE);
}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 return gate(r,l,y,h-l+1,1,RUINS_PALM_EXIT_GATE);
}
export function palmPair(a:RoomDef,b:RoomDef):PalmBranch|undefined{
 const id=a.id===RUINS_PALM_ROOM?b.id:b.id===RUINS_PALM_ROOM?a.id:undefined;
 return id===PALM_SHRINE_ROOM?'shrine':id===FRESCO_HALL_ROOM?'hall':undefined;
}
export function palmLinked(palm:Neighbor,other:Neighbor,branch:PalmBranch):boolean{
 if(!palm||!other||!isAuthoredRuinsPalm(palm)||palm.secret!==true)return false;
 if(branch==='shrine'){
  const a=L.east,b=L.shrine;
  return isPalmShrine(other)&&palm.x*CELL_W+a[0]+1===other.x*CELL_W+b[0]&&palm.y*CELL_H+a[1]===other.y*CELL_H+b[1]&&
   a[2]-a[1]===b[2]-b[1]&&side(palm,a,-1)&&side(other,b,1);
 }
 const a=L.bottom,b=L.hall;
 return isAuthoredFrescoHall(other)&&palm.x*CELL_W+a[0]===other.x*CELL_W+b[0]&&palm.y*CELL_H+a[2]+1===other.y*CELL_H+b[2]&&
  a[1]-a[0]===b[1]-b[0]&&hatch(palm,a,-1)&&hatch(other,b,1);
}
export function palmCrossing(from:RoomDef,to:RoomDef,branch:PalmBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(palmPair(from,to)!==branch)return false;const local=from.id===RUINS_PALM_ROOM;
 if(!palmLinked(local?from:to,local?to:from,branch))return false;
 if(branch==='shrine'){const [e,t,b]=local?L.east:L.shrine;return dir===(local?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(local?1:-1));}
 const [l,r,e]=local?L.bottom:L.hall;return dir===(local?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(local?1:-1));
}
export function palmGateFace(room:RoomDef,at:readonly[number,number],palm:Neighbor,shrine:Neighbor,hall:Neighbor):boolean|undefined{
 if(room.id===RUINS_PALM_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return palmLinked(room,shrine,'shrine');
 if(room.id===RUINS_PALM_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return palmLinked(room,hall,'hall');
 if(room.id===PALM_SHRINE_ROOM&&at[0]===L.shrine[0]&&at[1]===L.shrine[1])return palmLinked(palm,room,'shrine');
 if(room.id===FRESCO_HALL_ROOM&&at[0]===L.hall[0]&&at[1]===L.hall[2])return palmLinked(palm,room,'hall');
}
export function palmGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,palm:Neighbor,shrine:Neighbor,hall:Neighbor):boolean|undefined{
 const branch=flag===RUINS_PALM_ENTRY_GATE?'shrine':flag===RUINS_PALM_EXIT_GATE?'hall':undefined;
 if(!branch)return;
 const face:readonly[number,number]|undefined=branch==='shrine'?(room.id===RUINS_PALM_ROOM?[L.east[0],L.east[1]]:room.id===PALM_SHRINE_ROOM?[L.shrine[0],L.shrine[1]]:undefined):
   room.id===RUINS_PALM_ROOM?[L.bottom[0],L.bottom[2]]:room.id===FRESCO_HALL_ROOM?[L.hall[0],L.hall[2]]:undefined;
 // ab:light predates this route; never claim unrelated old Light gates.
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[1]))return flag===RUINS_PALM_EXIT_GATE?false:undefined;
 return palmAllows(branch,s)&&palmGateFace(room,face,palm,shrine,hall)===true;
}
export type PalmNeighbors={palm:Neighbor;shrine:Neighbor;hall:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{
 return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';
}
function approach(s:Archive):boolean{return s.abilities.includes('swim')&&(lakeDoorPositive(s.flags['boss:nahang'])||s.bosses.includes('nahang'));}
function witnessed(s:Archive):boolean{return approach(s)&&lakeDoorPositive(s.flags[THRESHOLD.witnessed]);}
export function palmCheckpoint(s:Archive,n:PalmNeighbors):string{
 const shrineRoot=witnessed(s)&&s.visited.includes(PALM_SHRINE_ROOM)&&!!n.shrine&&isPalmShrine(n.shrine);
 const hallRoot=witnessed(s)&&s.visited.includes(FRESCO_HALL_ROOM)&&!!n.hall&&isAuthoredFrescoHall(n.hall);
 const starts=n.palm?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.palm,L.start);
 if(s.visited.includes(RUINS_PALM_ROOM)&&actual&&((shrineRoot&&palmAllows('shrine',s)&&palmLinked(n.palm,n.shrine,'shrine'))||
   (hallRoot&&palmDiscovered(s)&&palmLinked(n.palm,n.hall,'hall'))))return RUINS_PALM_ROOM;
 if(shrineRoot)return PALM_SHRINE_ROOM;
 if(hallRoot)return FRESCO_HALL_ROOM;
 return approach(s)?'r_threshold_yard':'l_cave';
}
