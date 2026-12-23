import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {REED_ROOM,isAuthoredReedBundles} from '../world/reed-bundles-route';
import {SPLIT_GATE,SPLIT_LAYOUT,SPLIT_ROOM,isAuthoredSplit} from '../world/split-route';
import {reedBundlesAllowed,reedBundlesCheckpoint} from './expedition-reed-bundles-checkpoint';

type Neighbor=RoomDef|undefined;
type Archive=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>;
export const splitShoreAllowed=reedBundlesAllowed;

export function splitShoreGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>):boolean|undefined{
  if(flag!==SPLIT_GATE)return undefined;
  const face=isAuthoredSplit(room)?SPLIT_LAYOUT.reed.split:
    isAuthoredReedBundles(room)?SPLIT_LAYOUT.reed.reed:undefined;
  if(!face)return undefined;
  const [l,r,y]=face,gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  if(gates.length!==1||gates[0]?.w!==r-l+1||gates[0]?.h!==1||gates[0]?.flag!==SPLIT_GATE)return undefined;
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.')return undefined;
  return splitShoreAllowed(s);
}

export function splitShoreLinked(split:Neighbor,reed:Neighbor):boolean{
  if(!split||!reed||!isAuthoredSplit(split)||!isAuthoredReedBundles(reed))return false;
  const [rl,rr,ry]=SPLIT_LAYOUT.reed.reed,[sl,sr,sy]=SPLIT_LAYOUT.reed.split;
  if(reed.x*CELL_W+rl!==split.x*CELL_W+sl||reed.y*CELL_H+ry+1!==split.y*CELL_H+sy||rr-rl!==sr-sl)return false;
  for(const [room,l,r,y,inward] of [[reed,rl,rr,ry,-1],[split,sl,sr,sy,1]] as const){
    for(let x=l;x<=r;x++){
      const approach=room.rows[y+inward]?.[x];
      if(room.rows[y]?.[x]!=='.'||(approach!=='.'&&!(inward<0&&approach==='=')))return false;
    }
    const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
    if(gates.length!==1||gates[0]?.w!==r-l+1||gates[0]?.h!==1||gates[0]?.flag!==SPLIT_GATE)return false;
  }
  return true;
}

export function splitShorePair(a:RoomDef,b:RoomDef):boolean{
  return a.id===SPLIT_ROOM&&b.id===REED_ROOM||a.id===REED_ROOM&&b.id===SPLIT_ROOM;
}

export function splitShoreCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number):boolean{
  const up=from.id===SPLIT_ROOM;
  if(!splitShoreLinked(up?from:to,up?to:from))return false;
  const [l,r]=up?SPLIT_LAYOUT.reed.split:SPLIT_LAYOUT.reed.reed;
  return dir===(up?'u':'d')&&x>=l&&x<=r;
}

export function splitShoreCheckpoint(s:Archive,split:Neighbor,reed:Neighbor,basket:Neighbor):string{
  if(split&&s.visited.includes(SPLIT_ROOM)&&splitShoreAllowed(s)&&splitShoreLinked(split,reed)){
    const [x,y]=SPLIT_LAYOUT.start,starts=split.ents?.filter(e=>e.type==='start')??[];
    if(starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&split.rows[y]?.[x]==='.'&&
      split.rows[y-1]?.[x]==='.'&&split.rows[y+1]?.[x]==='#')return SPLIT_ROOM;
  }
  return reedBundlesCheckpoint(s,reed,basket);
}
