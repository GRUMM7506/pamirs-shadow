import type {SaveData} from '../game/save';
import {EMPTY_NEST_ROOM,isAuthoredEmptyNest} from '../world/empty-nest-route';
import {REED_SEA_ROOM,reedSeaCheckpoint} from '../world/expedition-reed-sea';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {TUGAI_OXBOW_LAYOUT,TUGAI_OXBOW_ROOM,isAuthoredTugaiOxbow} from '../world/tugai-oxbow-route';
import {WILLOW_GATE,WILLOW_LAYOUT,WILLOW_ROOM,isAuthoredWillow} from '../world/willow-route';
import {emptyNestAllowed,emptyNestCheckpoint} from './expedition-tugai-nest-checkpoint';

type Neighbor=RoomDef|undefined;
type Archive=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>;
type Branch='nest'|'oxbow';
type Face=readonly [number,number,number];
export type WillowNeighbors=Readonly<{nest:Neighbor;oxbow:Neighbor;split:Neighbor;reed:Neighbor;basket:Neighbor}>;
export const willowAllowed=emptyNestAllowed;

function gate(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===WILLOW_GATE;
}
function side(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  return room.rows[b+1]?.[x]==='#'&&room.rows[b+1]?.[x+inward]==='#'&&gate(room,x,t,1,b-t+1);
}
function collar(room:RoomDef,[l,r,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=r;x++){
    const next=room.rows[y+inward]?.[x];
    if(room.rows[y]?.[x]!=='.'||next!=='.'&&!(inward===-1&&next==='='))return false;
  }
  return gate(room,l,y,r-l+1,1);
}
export function willowGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>):boolean|undefined{
  if(flag!==WILLOW_GATE)return undefined;
  const exact=isAuthoredWillow(room)?side(room,WILLOW_LAYOUT.nest.willow,-1)||collar(room,WILLOW_LAYOUT.oxbow.willow,1)
    :isAuthoredEmptyNest(room)?side(room,WILLOW_LAYOUT.nest.nest,1)
      :isAuthoredTugaiOxbow(room)&&collar(room,WILLOW_LAYOUT.oxbow.oxbow,-1);
  return exact?willowAllowed(s):undefined;
}
export function willowLinked(willow:Neighbor,other:Neighbor,branch:Branch):boolean{
  if(!willow||!other||!isAuthoredWillow(willow))return false;
  if(branch==='nest'){
    const w=WILLOW_LAYOUT.nest.willow,n=WILLOW_LAYOUT.nest.nest;
    return isAuthoredEmptyNest(other)&&willow.x*CELL_W+w[0]+1===other.x*CELL_W+n[0]&&
      willow.y*CELL_H+w[1]===other.y*CELL_H+n[1]&&w[2]-w[1]===n[2]-n[1]&&side(willow,w,-1)&&side(other,n,1);
  }
  const w=WILLOW_LAYOUT.oxbow.willow,o=WILLOW_LAYOUT.oxbow.oxbow;
  return isAuthoredTugaiOxbow(other)&&willow.x*CELL_W+w[0]===other.x*CELL_W+o[0]&&
    willow.y*CELL_H+w[2]===other.y*CELL_H+o[2]+1&&w[1]-w[0]===o[1]-o[0]&&collar(willow,w,1)&&collar(other,o,-1);
}
export function willowPair(a:RoomDef,b:RoomDef):Branch|undefined{
  const other=a.id===WILLOW_ROOM?b:b.id===WILLOW_ROOM?a:undefined;
  return other?.id===EMPTY_NEST_ROOM?'nest':other?.id===TUGAI_OXBOW_ROOM?'oxbow':undefined;
}
export function willowCrossing(from:RoomDef,to:RoomDef,branch:Branch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const local=from.id===WILLOW_ROOM;
  if(!willowLinked(local?from:to,local?to:from,branch))return false;
  if(branch==='nest'){
    const [,t,b]=local?WILLOW_LAYOUT.nest.willow:WILLOW_LAYOUT.nest.nest;
    return dir===(local?'r':'l')&&y>=t&&y<=b;
  }
  const [l,r]=local?WILLOW_LAYOUT.oxbow.willow:WILLOW_LAYOUT.oxbow.oxbow;
  return dir===(local?'u':'d')&&x>=l&&x<=r;
}

function start(room:RoomDef,[x,y]:readonly [number,number],allowBoards=false):boolean{
  const starts=room.ents?.filter(e=>e.type==='start')??[],floor=room.rows[y+1]?.[x];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.'&&
    (floor==='#'||allowBoards&&floor==='=');
}

export function willowCheckpoint(s:Archive,willow:Neighbor,from:WillowNeighbors):string{
  const {nest,oxbow,split,reed,basket}=from;
  if(willow&&s.visited.includes(WILLOW_ROOM)&&willowAllowed(s)&&start(willow,WILLOW_LAYOUT.start)&&
      (willowLinked(willow,nest,'nest')||willowLinked(willow,oxbow,'oxbow')))return WILLOW_ROOM;
  if(oxbow&&s.visited.includes(TUGAI_OXBOW_ROOM)&&isAuthoredTugaiOxbow(oxbow)&&start(oxbow,TUGAI_OXBOW_LAYOUT.start,true)&&
    reedSeaCheckpoint(s)===REED_SEA_ROOM)return TUGAI_OXBOW_ROOM;
  return emptyNestCheckpoint(s,nest,split,reed,basket);
}
