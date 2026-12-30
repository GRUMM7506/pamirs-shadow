import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {cloudPastureLinked} from '../story/expedition-cloud-pasture-route';
import {CLOUD_PASTURE_LAYOUT as C,isAuthoredCloudPasture} from '../world/cloud-pasture-route';
import {isAuthoredShears} from '../world/shears-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#41443d', GREY='#74796a', PALE='#a8ab94', WOOD='#806d51', HEMP='#bda47b';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ground(r:RoomDef,x:number,f:number,n=1):boolean{
  if(at(r,x,f)!=='#')return false;
  for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;
  return true;
}
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function stake(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x,f,2))return;
  const u=px(x+.5),v=px(f);
  ink(c,DARK,u-3,v-30,6,30);
  ink(c,WOOD,u-2,v-29,4,26);
  ink(c,HEMP,u-1,v-28,1,21);
  ink(c,DARK,u-4,v-28,8,4);
  ink(c,HEMP,u-4,v-27,8,2); // live actor attaches ribbon here
  ink(c,GREY,u-5,v-4,11,4);ink(c,PALE,u-3,v-4,6);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,catching=false):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,f))continue;
    const n=hash2(x,f,170),u=px(x),v=px(f);
    if(catching||n>.62){
      ink(c,DARK,u+1,v-2,13,2);
      ink(c,GREY,u+2,v-2,11);
      if(n>.3)ink(c,PALE,u+3+Math.floor(n*4),v-3,5);
      if(catching&&n>.6){
        ink(c,GREY,u+4,v-5,6,3);
        ink(c,PALE,u+5,v-5,3);
      }
    }
  }
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,d:1|-1):void{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return;
  const a=px(x+(d>0?1:0)),b=px(f)+4;
  stroke(c,DARK,a+d*2,b+11,a-d*12,b,3);
  stroke(c,WOOD,a+d*2,b+10,a-d*12,b);
  ink(c,HEMP,a-d*12,b,3,2);
}
function floorMount(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,bed:number):void{
  if(at(r,x,f)!=='='||!ground(r,x,bed)||bed-f>5)return;
  for(let y=f+1;y<bed;y++)if(at(r,x,y)!=='.')return;
  const a=px(x+.5),v=px(f)+4,b=px(bed);
  ink(c,DARK,a-3,v,7,b-v);
  ink(c,WOOD,a-2,v+1,5,b-v-2);
  ink(c,HEMP,a-1,v+2,1,b-v-4);
  ink(c,GREY,a-5,b-4,11,4);
}
function post(c:CanvasRenderingContext2D,r:RoomDef,x:number,roof:number,f:number):void{
  if(at(r,x,roof)!=='#'||!ground(r,x,f,f-roof-1))return;
  const a=px(x+.5),v=px(roof+1),b=px(f);
  ink(c,DARK,a-3,v,7,b-v);
  ink(c,WOOD,a-2,v+2,5,b-v-4);
  ink(c,HEMP,a-1,v+4,1,b-v-8);
  ink(c,WOOD,a-6,v,13,4);
  ink(c,GREY,a-5,b-3,11,3);
}
function shelter(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,f)||!ground(r,x,f)||!ground(r,x+1,f))return;
  const a=px(x+.5),v=px(f);
  // Low weathered rest ledge, visibly not a lamp, collectible or door.
  ink(c,DARK,a-16,v-3,33,3);
  ink(c,GREY,a-14,v-9,29,6);
  ink(c,PALE,a-11,v-10,23,2);
}
/** No live wind, lookout payoff or distant town is baked in this layer. */
export function cloudPastureArchitecture(room:RoomDef,shearsRoom:RoomDef|undefined,
  cloudRoom:RoomDef|undefined,base?:Painter):Painter|undefined{
  const native=isAuthoredCloudPasture(room),shears=isAuthoredShears(room)?room:shearsRoom;
  if(!cloudPastureLinked(shears,native?room:cloudRoom)||(!native&&room!==shears))return base;
  return(c,lights)=>{
    if(!native)base?.(c,lights);
    c.save();
    if(native){
      const f=C.gustLaunch[2];
      stake(c,room,31,f);stake(c,room,41,f);
      for(const [l,h,z] of C.lips){cheek(c,room,l,z,-1);cheek(c,room,h,z,1);}
      const [l,h,b]=C.catch;
      gravel(c,room,l,h,b,true);
      const [tl,tr,t]=C.toe;
      cheek(c,room,tl,t,-1);
      floorMount(c,room,tr,t,b);
      cheek(c,room,40,t,1);
      floorMount(c,room,38,t,b);
      for(const [a,z,f0] of C.middle){gravel(c,room,a,z,f0);post(c,room,a+7,19,f0);}
      const [a,z]=C.lookoutSpine.shaft;
      for(const f0 of C.lookoutSpine.treads){cheek(c,room,a,f0,-1);cheek(c,room,z,f0,1);}
      gravel(c,room,106,127,11);
      shelter(c,room,111,11);
      post(c,room,129,4,11);
    }else{
      const [x,top,bottom]=C.shears;
      // Genuine collar only; physically closed future mouth is left alone.
      gravel(c,room,x-2,x-1,bottom+1,true);
      if(at(room,x-1,top-1)==='#')post(c,room,x-1,top-1,bottom+1);
    }
    c.restore();
  };
}
