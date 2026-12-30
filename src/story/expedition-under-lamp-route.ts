import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FRAME_ROOM,isAuthoredFrame} from '../world/frame-route';
import {UNDER_CUT_ROOM,isAuthoredUnderCut} from '../world/under-cut-route';
import {UNDER_LAMP_ROOM,UNDER_LAMP_GATE,UNDER_LAMP_LAYOUT as L,isAuthoredUnderLamp} from '../world/under-lamp-route';
import {frameAllows} from './expedition-frame-route';
type Progress=Pick<SaveData,'abilities'>;
type Face=readonly[number,number,number];
export type LampBranch='cut'|'frame';
export function underLampAllows(s:Progress):boolean{return frameAllows(s);}
export function underLampPair(a:RoomDef,b:RoomDef):LampBranch|undefined{
  const other=a.id===UNDER_LAMP_ROOM?b.id:b.id===UNDER_LAMP_ROOM?a.id:undefined;
  return other===UNDER_CUT_ROOM?'cut':other===FRAME_ROOM?'frame':undefined;
}
function gate(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===UNDER_LAMP_GATE;
}
function lane(room:RoomDef,[x,t,b]:Face,inside:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inside]!=='.')return false;
  return room.rows[b+1]?.[x]==='#'&&room.rows[b+1]?.[x+inside]==='#'&&gate(room,x,t,1,b-t+1);
}
function frameHatch(room:RoomDef,[l,r,y]:Face):boolean{
  // Deliberate descent through the former f47 catch. Both air rows below
  // it remain open; a cold bottom gate has a dry, ordinary escape.
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y-1]?.[x]!=='.'||
    room.rows[y-2]?.[x]!=='.'||room.rows[y-3]?.[x]!=='=')return false;
  return gate(room,l,y,r-l+1,1);
}
function lampHatch(room:RoomDef,[l,r,y]:Face):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+1]?.[x]!=='.')return false;
  return gate(room,l,y,r-l+1,1);
}
export function underLampLinked(lamp:RoomDef|undefined,other:RoomDef|undefined,branch:LampBranch):boolean{
  if(!lamp||!other||!lamp.secret||!other.secret||!isAuthoredUnderLamp(lamp))return false;
  if(branch==='cut'){
    if(!isAuthoredUnderCut(other))return false;
    const a=L.east,b=L.cut;
    return lamp.x*CELL_W+a[0]+1===other.x*CELL_W+b[0]&&lamp.y*CELL_H+a[1]===other.y*CELL_H+b[1]&&
      a[2]-a[1]===b[2]-b[1]&&lane(lamp,a,-1)&&lane(other,b,1);
  }
  if(!isAuthoredFrame(other))return false;
  const a=L.frame,b=L.roof;
  return other.x*CELL_W+a[0]===lamp.x*CELL_W+b[0]&&other.y*CELL_H+a[2]+1===lamp.y*CELL_H+b[2]&&
    a[1]-a[0]===b[1]-b[0]&&frameHatch(other,a)&&lampHatch(lamp,b);
}
export function underLampCrossing(from:RoomDef,to:RoomDef,branch:LampBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(underLampPair(from,to)!==branch)return false;
  const leaving=from.id===UNDER_LAMP_ROOM;
  if(!underLampLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='cut'){
    const [edge,t,b]=leaving?L.east:L.cut;
    return dir===(leaving?'r':'l')&&(x===edge||x===edge+(leaving?1:-1))&&y>=t&&y<=b;
  }
  const [l,r,e]=leaving?L.roof:L.frame;
  return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(leaving?-1:1));
}
export function underLampGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==UNDER_LAMP_GATE)return;
  const side=([x,t]:Face)=>at[0]===x&&at[1]===t;
  const vertical=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(isAuthoredUnderCut(room)&&side(L.cut))return !!room.secret&&underLampAllows(s)&&lane(room,L.cut,1);
  if(isAuthoredUnderLamp(room)&&side(L.east))return !!room.secret&&underLampAllows(s)&&lane(room,L.east,-1);
  if(isAuthoredFrame(room)&&vertical(L.frame))return !!room.secret&&underLampAllows(s)&&frameHatch(room,L.frame);
  if(isAuthoredUnderLamp(room)&&vertical(L.roof))return !!room.secret&&underLampAllows(s)&&lampHatch(room,L.roof);
  return undefined;
}
