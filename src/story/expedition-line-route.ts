import type {SaveData} from '../game/save';
import {isExpeditionHomeStairs} from '../world/flooded-home';
import {HOME} from '../world/flooded-home';
import {LINE_HOME_GATE,LINE_LAYOUT as L,LINE_RAIL_GATE,LINE_ROOM,LINE_YARD_GATE,isAuthoredLine} from '../world/line-route';
import {THRESHOLD} from '../world/panjakent-threshold';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SOGD_RAIL,SOGD_SHUTTERS} from '../world/sogd-shutters';
import {clayPositive} from './expedition-clay';

const YARD_ROOM='r_threshold_yard', HOME_ROOM='l_home_stairs';
type Progress=Pick<SaveData,'flags'|'bosses'>;
type Archive=Pick<SaveData,'flags'|'bosses'|'visited'>;
type Face=readonly [number,number,number];
type Side='u'|'d'|'l'|'r';
export type LineBranch='yard'|'rail'|'home';

function isYard(r:RoomDef):boolean{
  return r.id===YARD_ROOM&&r.x===-23&&r.y===-3&&r.w===3&&r.h===3&&r.footprint?.join('/')==='111/001/011';
}
function isRail(r:RoomDef):boolean{
  return r.id===SOGD_RAIL&&r.x===-28&&r.y===-2&&r.w===2&&r.h===3&&r.footprint?.join('/')==='11/10/11';
}

export function lineAllows(branch:LineBranch,s:Progress):boolean{
  if(branch==='yard')return clayPositive(s.flags[THRESHOLD.witnessed]);
  if(branch==='rail')return clayPositive(s.flags[SOGD_SHUTTERS]);
  return clayPositive(s.flags[HOME.kitchen])&&(s.bosses.includes('bronze')||clayPositive(s.flags['boss:bronze']));
}

function shutter(r:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===flag;
}
function horizontal(r:RoomDef,[x,top,bottom]:Face,inward:1|-1):boolean{
  if(r.rows[bottom+1]?.[x]!=='#'||r.rows[bottom+1]?.[x+inward]!=='#')return false;
  for(let y=top;y<=bottom;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
  return shutter(r,x,top,1,bottom-top+1,LINE_YARD_GATE);
}
function vertical(r:RoomDef,[left,right,y]:Face,inward:1|-1,flag:string):boolean{
  for(let x=left;x<=right;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!=='.')return false;
  return shutter(r,left,y,right-left+1,1,flag);
}

export function lineLinked(line:RoomDef|undefined,other:RoomDef|undefined,branch:LineBranch):boolean{
  if(!line||!other||!isAuthoredLine(line))return false;
  if(branch==='yard'){
    const x=L.yard.line,y=L.yard.yard;
    return isYard(other)&&line.x*CELL_W+x[0]+1===other.x*CELL_W+y[0]&&
      line.y*CELL_H+x[1]===other.y*CELL_H+y[1]&&x[2]-x[1]===y[2]-y[1]&&
      horizontal(line,x,-1)&&horizontal(other,y,1);
  }
  const rail=branch==='rail';
  const x=rail?L.rail.line:L.home.line;
  const y=rail?L.rail.rail:L.home.home;
  const flag=rail?LINE_RAIL_GATE:LINE_HOME_GATE;
  const inward=rail?-1:1;
  return (rail?isRail(other):isExpeditionHomeStairs(other))&&line.x*CELL_W+x[0]===other.x*CELL_W+y[0]&&
    line.y*CELL_H+x[2]-inward===other.y*CELL_H+y[2]&&x[1]-x[0]===y[1]-y[0]&&
    vertical(line,x,inward,flag)&&vertical(other,y,rail?1:-1,flag);
}

export function lineGateProof(r:RoomDef,flag:string,s:Progress,at?:readonly [number,number]):boolean|undefined{
  const exact=(x:number,y:number)=>!at||at[0]===x&&at[1]===y;
  if(flag===LINE_YARD_GATE){
    const a=L.yard.line,b=L.yard.yard;
    if(isAuthoredLine(r)&&exact(a[0],a[1])&&horizontal(r,a,-1)||isYard(r)&&exact(b[0],b[1])&&horizontal(r,b,1))
      return lineAllows('yard',s);
  }else if(flag===LINE_RAIL_GATE){
    const a=L.rail.line,b=L.rail.rail;
    if(isAuthoredLine(r)&&exact(a[0],a[2])&&vertical(r,a,-1,flag)||isRail(r)&&exact(b[0],b[2])&&vertical(r,b,1,flag))
      return lineAllows('rail',s);
  }else if(flag===LINE_HOME_GATE){
    const a=L.home.line,b=L.home.home;
    if(isAuthoredLine(r)&&exact(a[0],a[2])&&vertical(r,a,1,flag)||isExpeditionHomeStairs(r)&&exact(b[0],b[2])&&vertical(r,b,-1,flag))
      return lineAllows('home',s);
  }
  return undefined;
}

export function linePair(from:RoomDef,to:RoomDef):LineBranch|undefined{
  const other=from.id===LINE_ROOM?to.id:to.id===LINE_ROOM?from.id:'';
  return other===YARD_ROOM?'yard':other===SOGD_RAIL?'rail':other===HOME_ROOM?'home':undefined;
}

export function lineCrossing(from:RoomDef,to:RoomDef,branch:LineBranch,dir:Side,x:number,y:number):boolean{
  const leaving=from.id===LINE_ROOM;
  if(!lineLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='yard'){
    const [,top,bottom]=leaving?L.yard.line:L.yard.yard;
    return dir===(leaving?'r':'l')&&y>=top&&y<=bottom;
  }
  const rail=branch==='rail';
  const [left,right]=rail?(leaving?L.rail.line:L.rail.rail):(leaving?L.home.line:L.home.home);
  return dir===(leaving===rail?'d':'u')&&x>=left&&x<=right;
}

export function lineCheckpointReady(s:Archive,line?:RoomDef,yard?:RoomDef,rail?:RoomDef,home?:RoomDef):boolean{
  if(!line||!s.visited.includes(LINE_ROOM)||!([['yard',yard],['rail',rail],['home',home]] as const)
    .some(([branch,neighbor])=>lineAllows(branch,s)&&lineLinked(line,neighbor,branch)))return false;
  const [x,y]=L.start,start=line.ents?.filter(e=>e.type==='start')??[];
  return start.length===1&&start[0]?.x===x&&start[0]?.y===y&&line.rows[y-1]?.[x]==='.'&&
    line.rows[y]?.[x]==='.'&&line.rows[y+1]?.[x]==='#';
}

/** Only return to an earned connected neighbor or an actual older save point. */
export function lineCheckpointFallback(s:Archive,line?:RoomDef,yard?:RoomDef,rail?:RoomDef,home?:RoomDef,prior?:RoomDef):string{
  for(const [branch,r] of [['yard',yard],['rail',rail],['home',home]] as const){
    if(r&&s.visited.includes(r.id)&&lineAllows(branch,s)&&lineLinked(line,r,branch))return r.id;
  }
  if(prior&&prior.id!==LINE_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return 'c_roof';
}
