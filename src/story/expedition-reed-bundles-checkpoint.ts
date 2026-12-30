import type {SaveData} from '../game/save';
import {POST_BASKET_LAYOUT,POST_BASKET_ROOM,isAuthoredPostBasket,postBasketCheckpoint} from '../world/expedition-post-basket';
import {REED_GATE,REED_LAYOUT,REED_ROOM,isAuthoredReedBundles} from '../world/reed-bundles-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';

type Neighbor=RoomDef|undefined;
type Archive=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>;

export function reedBundlesAllowed(s:Pick<SaveData,'abilities'>):boolean{
  return s.abilities.includes('double');
}

/** The native collider has the same rule as crossing, only for an authored
 * face with the declared four-tile shutter. Raw ab:double elsewhere is unchanged. */
export function reedBundlesGateProof(room:RoomDef,flag:string,s:Pick<SaveData,'abilities'>):boolean|undefined{
  if(flag!==REED_GATE)return undefined;
  const face=isAuthoredReedBundles(room)?REED_LAYOUT.basket.reed:
    isAuthoredPostBasket(room)?REED_LAYOUT.basket.basket:undefined;
  if(!face)return undefined;
  const [l,r,y]=face;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  if(gates.length!==1||gates[0]?.w!==r-l+1||gates[0]?.h!==1||gates[0]?.flag!==flag)return undefined;
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.')return undefined;
  return reedBundlesAllowed(s);
}

export function reedBundlesLinked(reed:Neighbor,basket:Neighbor):boolean{
  if(!reed||!basket||!isAuthoredReedBundles(reed)||!isAuthoredPostBasket(basket))return false;
  const [a,b,y]=REED_LAYOUT.basket.basket,[l,r,top]=REED_LAYOUT.basket.reed;
  if(basket.x*CELL_W+a!==reed.x*CELL_W+l||basket.y*CELL_H+y+1!==reed.y*CELL_H+top||b-a!==r-l)return false;
  for(const [room,left,right,row,inward] of [[basket,a,b,y,-1],[reed,l,r,top,1]] as const){
    for(let x=left;x<=right;x++){
      const inside=room.rows[row+inward]?.[x];
      if(room.rows[row]?.[x]!=='.'||(inside!=='.'&&!(inward===-1&&inside==='=')))return false;
    }
    const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===left&&e.y===row)??[];
    if(gates.length!==1||gates[0]?.w!==right-left+1||gates[0]?.h!==1||gates[0]?.flag!==REED_GATE)return false;
  }
  return true;
}

export function reedBundlesPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===REED_ROOM&&b.id===POST_BASKET_ROOM||b.id===REED_ROOM&&a.id===POST_BASKET_ROOM;
}

export function reedBundlesCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number):boolean{
  const up=from.id===REED_ROOM;
  if(!reedBundlesLinked(up?from:to,up?to:from))return false;
  const [l,r]=up?REED_LAYOUT.basket.reed:REED_LAYOUT.basket.basket;
  return dir===(up?'u':'d')&&x>=l&&x<=r;
}

function dryStart(room:RoomDef,[x,y]:readonly [number,number]):boolean{
  const starts=room.ents?.filter(e=>e.type==='start')??[],floor=room.rows[y+1]?.[x];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.'&&
    (floor==='#'||floor==='=');
}

export function reedBundlesCheckpoint(s:Archive,reed:Neighbor,basket:Neighbor):string{
  const known=(id:string)=>s.visited.includes(id);
  if(reed&&known(REED_ROOM)&&reedBundlesAllowed(s)&&reedBundlesLinked(reed,basket)&&dryStart(reed,REED_LAYOUT.start))return REED_ROOM;
  if(basket&&known(POST_BASKET_ROOM)&&isAuthoredPostBasket(basket)&&
    postBasketCheckpoint(s)===POST_BASKET_ROOM&&dryStart(basket,POST_BASKET_LAYOUT.start))return POST_BASKET_ROOM;
  for(const prior of ['l_cave','v_camp','v_foot'])if(known(prior)||s.saveId===prior)return prior;
  return 'c_roof';
}
