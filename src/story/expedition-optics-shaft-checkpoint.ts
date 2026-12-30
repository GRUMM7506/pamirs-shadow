import type {SaveData} from '../game/save';
import {OBSERVATORY_LAYOUT,OBSERVATORY_ROOM,isAuthoredObservatory,observatoryCheckpoint} from '../world/expedition-observatory';
import {WIND_WHISTLE_LAYOUT,WIND_WHISTLE_ROOM,isAuthoredWindWhistle,windWhistleCheckpoint} from '../world/expedition-wind-whistle';
import {LENS_GATE,LENS_LAYOUT,LENS_ROOM,isAuthoredLens} from '../world/lens-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {opticsPostPeak,opticsShaftAuthorized} from './expedition-optics-shaft';

type Progress=Pick<SaveData,'flags'|'bosses'>;
type Archive=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>;
type Neighbor=RoomDef|undefined;
type Branch='whistle'|'star';
type Face=readonly [number,number,number];

function gate(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===LENS_GATE;
}

function horizontal(west:RoomDef,[wx,wt,wb]:Face,east:RoomDef,[ex,et,eb]:Face):boolean{
  if(west.x*CELL_W+wx+1!==east.x*CELL_W+ex||west.y*CELL_H+wt!==east.y*CELL_H+et||wb-wt!==eb-et)return false;
  for(const [room,x,top,bottom] of [[west,wx,wt,wb],[east,ex,et,eb]] as const){
    const floor=room.rows[bottom+1]?.[x];
    if(floor!=='#'&&floor!=='=')return false;
    for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.')return false;
    if(!gate(room,x,top,1,bottom-top+1))return false;
  }
  return true;
}

function vertical(upper:RoomDef,[ul,ur,uy]:Face,lower:RoomDef,[ll,lr,ly]:Face):boolean{
  if(upper.x*CELL_W+ul!==lower.x*CELL_W+ll||upper.y*CELL_H+uy+1!==lower.y*CELL_H+ly||ur-ul!==lr-ll)return false;
  for(const [room,l,r,y,inward] of [[upper,ul,ur,uy,-1],[lower,ll,lr,ly,1]] as const){
    for(let x=l;x<=r;x++){
      const approach=room.rows[y+inward]?.[x];
      if(room.rows[y]?.[x]!=='.'||approach!=='.'&&approach!=='=')return false;
    }
    if(!gate(room,l,y,r-l+1,1))return false;
  }
  return true;
}

export function opticsShaftLinked(lens:Neighbor,other:Neighbor,branch:Branch):boolean{
  if(!lens||!other||!isAuthoredLens(lens))return false;
  return branch==='whistle'
    ?isAuthoredWindWhistle(other)&&horizontal(lens,LENS_LAYOUT.whistle.lens,other,LENS_LAYOUT.whistle.whistle)
    :isAuthoredObservatory(other)&&vertical(lens,LENS_LAYOUT.star.lens,other,LENS_LAYOUT.star.star);
}

export function opticsShaftPair(a:RoomDef,b:RoomDef):Branch|undefined{
  const other=a.id===LENS_ROOM?b:b.id===LENS_ROOM?a:undefined;
  return other?.id===WIND_WHISTLE_ROOM?'whistle':other?.id===OBSERVATORY_ROOM?'star':undefined;
}

export function opticsShaftCrossing(from:RoomDef,to:RoomDef,branch:Branch,dir:'u'|'d'|'r'|'l',x:number,y:number):boolean{
  const local=from.id===LENS_ROOM;
  if(!opticsShaftLinked(local?from:to,local?to:from,branch))return false;
  if(branch==='whistle'){
    const [,t,b]=local?LENS_LAYOUT.whistle.lens:LENS_LAYOUT.whistle.whistle;
    return dir===(local?'r':'l')&&y>=t&&y<=b;
  }
  const [l,r]=local?LENS_LAYOUT.star.lens:LENS_LAYOUT.star.star;
  return dir===(local?'d':'u')&&x>=l&&x<=r;
}

export function opticsShaftGateProof(room:RoomDef,flag:string,s:Progress):boolean|undefined{
  return flag===LENS_GATE&&(isAuthoredLens(room)||isAuthoredObservatory(room)||isAuthoredWindWhistle(room))
    ?opticsShaftAuthorized(s):undefined;
}

function dryStart(room:RoomDef,[x,y]:readonly [number,number]):boolean{
  const starts=room.ents?.filter(e=>e.type==='start')??[],floor=room.rows[y+1]?.[x];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y]?.[x]==='.'&&
    room.rows[y-1]?.[x]==='.'&&(floor==='#'||floor==='=');
}

export function opticsShaftCheckpoint(s:Archive,lens:Neighbor,star:Neighbor,whistle:Neighbor):string{
  const known=(id:string)=>s.visited.includes(id);
  if(lens&&known(LENS_ROOM)&&opticsShaftAuthorized(s)&&dryStart(lens,LENS_LAYOUT.start)&&
    (opticsShaftLinked(lens,star,'star')||opticsShaftLinked(lens,whistle,'whistle')))return LENS_ROOM;
  if(star&&known(OBSERVATORY_ROOM)&&isAuthoredObservatory(star)&&opticsPostPeak(s)&&
    observatoryCheckpoint(s)===OBSERVATORY_ROOM&&dryStart(star,OBSERVATORY_LAYOUT.start))return OBSERVATORY_ROOM;
  if(whistle&&known(WIND_WHISTLE_ROOM)&&isAuthoredWindWhistle(whistle)&&
    windWhistleCheckpoint(s)===WIND_WHISTLE_ROOM&&dryStart(whistle,WIND_WHISTLE_LAYOUT.start))return WIND_WHISTLE_ROOM;
  for(const prior of ['l_cave','v_camp','v_foot'])if(known(prior)||s.saveId===prior)return prior;
  return 'c_roof';
}
