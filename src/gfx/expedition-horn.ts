import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {hornLinked} from '../story/expedition-horn-route';
import {isAuthoredCloudPasture} from '../world/cloud-pasture-route';
import {HORN_LAYOUT as H,isAuthoredHorn} from '../world/horn-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
type Neighbors={cloud?:RoomDef;threads?:RoomDef};
const DARK='#47443a', WOOD='#79674e', HEMP='#bdaa7c', STONE='#857f6d', PALE='#b3aa92';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function dry(r:RoomDef,x:number,f:number,head=1):boolean{
  if(at(r,x,f)!=='#')return false;
  for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  return true;
}
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function bracket(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(const [x,d,other] of [[l,-1,h],[h,1,l]] as const){
    if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')continue;
    // Use a longer knee where the opposite side of a real board overlooks
    // an open niche. It remains anchored in the stone cheek, never in air.
    const span=at(r,other-d,f)==='#'?12:24;
    const u=px(x+(d>0?1:0)),v=px(f)+4,b=u-d*span,a=u+d*2;
    stroke(c,DARK,a,v+12,b,v,3);
    stroke(c,WOOD,a,v+11,b,v);
    ink(c,HEMP,b,v,3,2);
  }
}
function suspension(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,top:number,bottom:number):void{
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x,top)!=='='||at(r,x+d,top)!=='#'||at(r,x,bottom)!=='=')continue;
    let clear=true;
    for(let y=top+1;y<bottom;y++)if(!['.','='].includes(at(r,x,y)??''))clear=false;
    if(!clear)continue;
    const u=px(x+.5),a=px(top)+5,b=px(bottom)+4;
    ink(c,DARK,u-1,a,3,b-a);ink(c,WOOD,u,a,1,b-a);
    for(let y=top;y<=bottom;y++)if(at(r,x,y)==='=')ink(c,HEMP,u-3,px(y)+4,7,2);
  }
}
function worn(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++){
    if(!dry(r,x,f))continue;
    const n=hash2(x,f,171),u=px(x),v=px(f);
    if(n>.56){
      ink(c,DARK,u+1,v-2,13,2);
      ink(c,STONE,u+2,v-2,11);
      if(n>.7)ink(c,PALE,u+4,v-3,6);
    }
  }
}
function support(c:CanvasRenderingContext2D,r:RoomDef,x:number,roof:number,f:number):void{
  if(at(r,x,roof)!=='#'||!dry(r,x,f,f-roof-1))return;
  const u=px(x+.5),a=px(roof+1),b=px(f);
  ink(c,DARK,u-4,a,9,b-a);
  ink(c,WOOD,u-3,a+2,7,b-a-4);
  ink(c,HEMP,u-1,a+4,1,b-a-8);
  for(let v=a+15;v<b-8;v+=18)ink(c,DARK,u-3,v,7,2);
  ink(c,WOOD,u-7,a,15,5);ink(c,STONE,u-6,b-4,13,4);
}
function pen(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++)if(!dry(r,x,f,2))return;
  const a=px(l+.5),b=px(h+.5),v=px(f);
  // The low taut rope fence has no moving gate or progress state.
  for(const x of [a,b]){
    ink(c,DARK,x-3,v-28,6,28);
    ink(c,WOOD,x-2,v-27,4,25);ink(c,HEMP,x-1,v-26,1,22);
    ink(c,STONE,x-5,v-3,11,3);
  }
  for(const y of [v-24,v-12]){
    const span=(b-a)/2;
    stroke(c,DARK,a,y,a+span,y+3,3);
    stroke(c,DARK,a+span,y+3,b,y,3);
    stroke(c,HEMP,a,y,a+span,y+3);
    stroke(c,HEMP,a+span,y+3,b,y);
    ink(c,HEMP,a-3,y-1,6,4);ink(c,HEMP,b-3,y-1,6,4);
  }
}
/** Static architectural mounts only; neither horn action, call waves
 * nor lamb appear in a baked neighbour preview. */
export function hornArchitecture(room:RoomDef,hornRoom:RoomDef|undefined,
  neighbors:Neighbors,base?:Painter):Painter|undefined{
  const native=isAuthoredHorn(room),horn=native?room:hornRoom;
  const cloud=isAuthoredCloudPasture(room)?room:neighbors.cloud;
  const lake=room.id==='l_threads'?room:neighbors.threads;
  const west=hornLinked(horn,cloud,'cloud'),down=hornLinked(horn,lake,'threads');
  const cloudSide=west&&room===cloud,lakeSide=down&&room===lake;
  if((native&&!west&&!down)||(!native&&!cloudSide&&!lakeSide))return base;
  return(c,lights)=>{
    if(!native)base?.(c,lights);
    c.save();
    if(native){
      const [l,h]=H.upperSpine.shaft;
      for(const f of H.upperSpine.treads)bracket(c,room,l,h,f);
      suspension(c,room,l,h,38,43);
      if(down){
        const [a,b]=H.lowerSpine.shaft;
        for(const f of H.lowerSpine.treads)bracket(c,room,a,b,f);
      }
      worn(c,room,4,69,11);
      support(c,room,23,5,11);support(c,room,64,5,11);
      worn(c,room,47,75,45);
      pen(c,room,...H.pen);
      // Keep the actor's small cradle at each horn station clear.
      support(c,room,84,33,38);
    }
    if(cloudSide){
      const [x,t,b]=H.cloud.cloud;
      worn(c,room,x-5,x-1,b+1);
      for(const i of [x-4,x-1])support(c,room,i,t-1,b+1);
    }
    if(lakeSide){
      const [a,b]=H.threads.threads;
      for(const f of H.threadsRoofTreads)bracket(c,room,a,b,f);
      suspension(c,room,a,b,H.threadsRoofTreads[0],H.threadsRoofTreads[3]);
    }
    c.restore();
  };
}
