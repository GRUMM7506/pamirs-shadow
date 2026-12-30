import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {TUGAI_COTTON_LAYOUT as L,isAuthoredTugaiCotton} from '../world/cotton-route';
import {isAuthoredTugaiNet} from '../world/net-route';
import {cottonLinked} from '../story/expedition-tugai-cotton-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#3a4738', BARK='#675941', WOOD='#8b7650', EDGE='#b1986c',
  ROPE='#a78c60', PALE='#d5c097', CLOTH='#c3b28e', OLIVE='#576e4d', REED='#7e835b', WATER='#526f60', IRON='#596152';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=2):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function lash(c:CanvasRenderingContext2D,u:number,y:number,w=9):void{
  ink(c,DARK,u-Math.floor(w/2)-1,y,w+2,5);ink(c,ROPE,u-Math.floor(w/2),y+1,w,3);
  stroke(c,PALE,u-3,y+1,u+3,y+3);stroke(c,BARK,u+3,y+1,u-3,y+3);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,BARK,u-6,v-3,13,3);ink(c,EDGE,u-5,v-3,11);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y+3,9,v-y-3);ink(c,BARK,u-3,y+1,7,v-y-4);ink(c,WOOD,u-2,y+1,3,v-y-5);
  ink(c,EDGE,u-2,y+4,1,v-y-9);ink(c,BARK,u-1,y,3,3);
  for(let q=y+15;q<v-7;q+=17){ink(c,DARK,u+1,q,2,3);ink(c,WOOD,u-1,q+1,2,3);}
  foot(c,u,v);
}
function dryBank(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)){
    const u=px(x),v=px(f);ink(c,'#5f5740',u+2,v-2,12,2);ink(c,EDGE,u+2+Math.floor(hash2(x,f,188)*5),v-2,5);
  }
}
function dryReeds(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(let k=0;k<7;k++){
    const a=u-12+k*4,h=12+Math.floor(hash2(x,k,188)*13);
    stroke(c,k%2?REED:OLIVE,u+k-3,v-1,a,v-h);if(k%3===0)ink(c,WOOD,a-1,v-h-2,3,4);
  }
  ink(c,DARK,u-12,v-2,25,2);
}
function wetReeds(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number):void{
  if(at(r,x,y)!=='~'||at(r,x,y+1)!=='#')return;
  const u=px(x+.5),v=px(y+1);
  ink(c,WATER,u-7,v-3,14,3);
  for(let k=0;k<5;k++){
    const a=u-5+k*3,h=10+Math.floor(hash2(x,k,188)*12);
    stroke(c,k%2?WATER:OLIVE,u,v-1,a,v-h);
    if(k%2===0)ink(c,REED,a-1,v-h-2,3,4);
  }
}
/** Worn loading strips lie on the actual stepped rock floors. Each
 * tread is a separate real height; never draw a smooth false ramp
 * or horizontal in the open gap. Wood ends are bolted to bedrock. */
function loadingStrip(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f,1))continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+1,v-4,14,4);ink(c,BARK,u+2,v-4,12,3);ink(c,WOOD,u+3,v-3,10,2);
    ink(c,EDGE,u+3,v-3,Math.min(10,5+Math.floor(hash2(x,f,188)*5)));
    ink(c,DARK,u+2,v-2,1);ink(c,PALE,u+12,v-2,1);
  }
}
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=px(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=px(x+(d===1?1:0));
    if(at(r,x+d,f)==='#'){
      const b=v+(at(r,x+d,f+1)==='#'?24:13);
      ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);stroke(c,DARK,u+d,b,u-d*18,v+5,4);
      stroke(c,WOOD,u+d,b,u-d*18,v+5,2);stroke(c,EDGE,u,b-1,u-d*18,v+5);lash(c,u-d*5,v+4,7);
    }else{
      let b=f+1;while(b<=f+4&&at(r,x,b)==='.')b++;
      if(b<=f+4&&at(r,x,b)==='#')post(c,px(x+.5),v+4,px(b));
    }
  }
}
/** Folded cotton samples on a grounded pallet, visibly smaller and
 * differently wrapped than the interactive rolling bale. No extra
 * pickup, chest or duplicate active bale is depicted. */
function cottonStorage(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1])foot(c,u+d*13,v);
  ink(c,DARK,u-21,v-8,43,6);ink(c,BARK,u-20,v-7,41,4);ink(c,WOOD,u-19,v-7,39,1);
  for(const [dx,w,h] of [[-12,14,11],[3,15,12],[13,10,9]] as const){
    const a=u+dx-Math.floor(w/2),y=v-8-h;
    ink(c,DARK,a+2,y,w-4,h);ink(c,DARK,a,y+2,w,h-3);ink(c,CLOTH,a+1,y+2,w-2,h-4);
    ink(c,PALE,a+3,y+1,w-6,3);ink(c,ROPE,u+dx-1,y+1,3,h-2);
    ink(c,EDGE,u+dx-1,y+2,2,1);ink(c,BARK,a+2,y+h-2,w-4,1);
  }
}
function windingDrum(c:CanvasRenderingContext2D,u:number,v:number,r:number):void{
  for(let y=-r;y<=r;y++){
    const w=Math.floor(Math.sqrt(r*r-y*y));ink(c,DARK,u-w,v+y,2*w+1);
    if(w>1)ink(c,WOOD,u-w+1,v+y,2*w-1);
    const a=r-4;if(Math.abs(y)<=a){const z=Math.floor(Math.sqrt(a*a-y*y));ink(c,IRON,u-z,v+y,2*z+1);}
  }
  for(let k=0;k<3;k++){
    const a=k*2*Math.PI/3;stroke(c,DARK,u,v,u+Math.cos(a)*(r-2),v+Math.sin(a)*(r-2),2);
    stroke(c,EDGE,u,v,u+Math.cos(a)*(r-2),v+Math.sin(a)*(r-2));
  }
  ink(c,DARK,u-2,v-2,5,5);ink(c,PALE,u-1,v-1,3,3);
}
/** Grounded top release control and worn loading foot. The bale is
 * live and is not duplicated by static storage. */
function releaseRig(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.control,f=y+1,u=px(x+.5),v=px(f);
  if(!ground(r,x-1,x+1,f,3))return;
  for(const d of [-1,1])post(c,u+d*12,v-32,v);
  ink(c,DARK,u-17,v-35,35,7);ink(c,BARK,u-16,v-34,33,5);ink(c,EDGE,u-15,v-33,31);
  windingDrum(c,u,v-21,10);
  stroke(c,DARK,u,v-21,u+13,v-32,3);stroke(c,ROPE,u,v-21,u+13,v-32,2);lash(c,u+13,v-32,7);
  ink(c,DARK,u-10,v-8,21,4);ink(c,WOOD,u-9,v-7,19,2);
}
/** Real lower draw-line eye positioned at exactly x39.5, y36.5.
 * A timber winch frame rooted on the dry receiving shelf, its top
 * beam is narrow and decorative, not a playable platform. */
function shelfRig(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.shelf,f=y+1,u=px(x+.5),v=px(f),top=px(L.anchor[1]+.5);
  if(!ground(r,x-1,x+1,f,3))return;
  for(const xx of [x-1,x+1])for(let yy=L.anchor[1];yy<f;yy++)if(at(r,xx,yy)!=='.')return;
  for(const d of [-1,1]){
    const q=u+d*17;post(c,q,top-5,v);
    stroke(c,DARK,q,v-30,q-d*12,v-4,4);stroke(c,WOOD,q,v-30,q-d*12,v-4,2);
  }
  ink(c,DARK,u-21,top-5,43,8);ink(c,BARK,u-20,top-4,41,6);ink(c,EDGE,u-19,top-4,39);
  for(const d of [-1,1])lash(c,u+d*16,top-3,7);
  windingDrum(c,u,top,9);
  // Visible mark on the dry receiving footing, never a paid item.
  ink(c,DARK,u-13,v-4,27,4);ink(c,WOOD,u-12,v-3,25,3);ink(c,EDGE,u-10,v-3,21);
}
/** Mooring/catch stake only on the real dry shore near the shallows.
 * There is no boat, route arrow, or false dock gate at future Moor. */
function catchPost(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.catch,f=y+1,u=px(x+.5),v=px(f);
  if(!ground(r,x,x,f,2))return;
  post(c,u,v-24,v);lash(c,u,v-20,11);
  ink(c,DARK,u-6,v-22,13,9);ink(c,IRON,u-5,v-21,11,7);ink(c,DARK,u-3,v-19,7,3);
  ink(c,EDGE,u-4,v-21,9,1);
  // Loose hemp coil sits on the real floor alongside the stake.
  if(ground(r,x+1,x+1,f,1)){
    const a=u+12;
    for(let k=-3;k<=3;k++){
      const w=Math.floor(8*Math.sqrt(Math.max(0,1-k*k/10)));
      ink(c,DARK,a-w,v-4+k,2*w+1);
      if(w>1)ink(c,ROPE,a-w+1,v-4+k,2*w-1);
      if(Math.abs(k)<=1)ink(c,DARK,a-3,v-4+k,7,1);
      if(k===-2&&w>2)ink(c,PALE,a-w+2,v-4+k,Math.max(1,w-2),1);
    }
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [l,h,f] of L.run)loadingStrip(c,r,l,h,f);
  cottonStorage(c,r,55,11);cottonStorage(c,r,34,13);dryReeds(c,r,11,19);
  // Lower shelf and dry catch remain separate fixtures and native
  // supports. A few river reeds end on the actual shallow bedrock.
  releaseRig(c,r);shelfRig(c,r);catchPost(c,r);
  const [wl,,wh,wb]=L.water;
  wetReeds(c,r,wl,wb);wetReeds(c,r,wh,wb);
}
/** Spare rigging on the actual lower Net floor, not a duplicate
 * cotton/quest bale. Coil is supported by a timber pallet and its
 * visible knot, away from the prior repair alcove. */
function riggingStorage(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1])foot(c,u+d*12,v);
  ink(c,DARK,u-18,v-8,37,6);ink(c,BARK,u-17,v-7,35,4);ink(c,WOOD,u-16,v-7,33);
  for(const [d,w,h] of [[-8,16,10],[8,13,8]] as const){
    const a=u+d,y=v-8;
    ink(c,DARK,a-Math.floor(w/2),y-h,w,h);ink(c,ROPE,a-Math.floor(w/2)+1,y-h+1,w-2,h-1);
    ink(c,DARK,a-3,y-h+3,7,h-5);ink(c,EDGE,a-Math.floor(w/2)+2,y-h+2,w-4,1);
    lash(c,a,y-h,5);
  }
}
/** Narrow only-new Net chamber. Old repair alcove starts at x31 and
 * its existing painter remains byte-for-byte prefix. The new real
 * stairs/landing get wood anchored to actual wall or floor. */
function netTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=L.net;
  if(at(r,x,t-1)==='#'&&at(r,x,t)==='.'&&ground(r,x,x+1,b+1,2)){
    ink(c,DARK,px(x),px(t),16,6);ink(c,BARK,px(x)+1,px(t)+1,14,4);lash(c,px(x)+7,px(t)+2,5);
  }
  const R=L.netRigging;
  dryBank(c,r,...R.westBank);dryBank(c,r,...R.eastBank);dryBank(c,r,...R.base);
  for(const f of R.treads)for(const [l,h] of [R.west,R.east]){
    for(let x=l;x<=h;){if(at(r,x,f)!=='='){x++;continue;}const a=x;while(x<=h&&at(r,x,f)==='=')x++;tread(c,r,a,x-1,f);}
  }
  // Actual lower rigging resting on the grounded chamber floor.
  // Keep it away from the old note and repair alcove.
  riggingStorage(c,r,12,R.floor);dryReeds(c,r,18,R.floor);riggingStorage(c,r,23,R.floor);
}
/** Exact linked authored pair, with old base painter unchanged. No
 * fake future Moor doorway or adjacent live-state decoration. */
export function tugaiCottonArchitecture(room:RoomDef,cotton:RoomDef|undefined,net:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredTugaiCotton(room),source=isAuthoredTugaiNet(room);
  if((!local&&!source)||!cottonLinked(local?room:cotton,source?room:net))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();if(local)native(c,room);else netTrim(c,room);c.restore();
  };
}
