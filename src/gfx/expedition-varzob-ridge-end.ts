import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimRidgeEnd} from '../world/ridge-end-route';
import {isAuthoredRimRidge} from '../world/ridge-route';
import {ridgeEndLinked} from '../story/expedition-ridge-end-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const DARK='#39413d',ROCK='#65736a',PALE='#afb6a4',WOOD='#88705a',CORD='#b4a184',IRON='#58615d';
const p=(u:number)=>Math.round(u*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function bolt(c:C,x:number,y:number):void{ink(c,DARK,x-2,y-2,5,5);ink(c,IRON,x-1,y-1,3,3);ink(c,PALE,x-1,y-1,2);}
function dry(r:RoomDef,a:number,b:number,f:number,n=2):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function post(c:C,x:number,y:number,f:number):void{if(f-y<6)return;ink(c,DARK,x-4,y,9,f-y);ink(c,WOOD,x-3,y+1,7,f-y-1);ink(c,CORD,x-2,y+2,1,f-y-5);ink(c,DARK,x-6,f-4,13,4);ink(c,ROCK,x-5,f-3,11,3);}
function treads(c:C,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
 for(const f of fs)for(let x=a;x<=b;){if(at(r,x,f)!=='='){x++;continue;}const l=x;while(x<=b&&at(r,x,f)==='=')x++;const h=x-1,v=p(f);
  for(const [tx,d] of [[l,-1],[h,1]] as const){const u=p(tx+(d===1?1:0));
   if(at(r,tx+d,f)==='#'){stroke(c,DARK,u,v+19,u-d*17,v+4,4);stroke(c,WOOD,u,v+18,u-d*17,v+4,2);bolt(c,u-d*5,v+5);}
   else{let y=f-1;while(y>=f-3&&at(r,tx,y)==='.')y--;if(y>=f-3&&['#','='].includes(at(r,tx,y)??'')){const x0=p(tx+.5);stroke(c,DARK,x0,p(y)+4,x0,v+4,3);stroke(c,CORD,x0,p(y)+4,x0,v+4);bolt(c,x0,v+4);}}
  }
 }
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,367)>.45){const u=p(x),v=p(f);ink(c,DARK,u+2,v-2,11,2);ink(c,ROCK,u+4,v-3,7);if(hash2(x,f,373)>.75)ink(c,PALE,u+6,v-3,3);}}
/** Real cracked arena stone. Not a hidden hole or damage strip. */
function crack(c:C,r:RoomDef):void{
 if(!dry(r,44,46,11,1))return;const u=p(44),v=p(11);
 stroke(c,DARK,u+3,v-3,u+16,v-7,3);stroke(c,DARK,u+16,v-7,u+27,v-3,3);stroke(c,DARK,u+27,v-3,u+44,v-6,3);
 stroke(c,PALE,u+4,v-4,u+16,v-8);stroke(c,ROCK,u+16,v-8,u+26,v-4);stroke(c,PALE,u+28,v-4,u+43,v-7);
 for(const [dx,h] of [[6,3],[19,4],[36,3]] as const){ink(c,DARK,u+dx,v-h,4,h);ink(c,ROCK,u+dx+1,v-h,2);}
}
/** Actual side one-way shelf seated on real stage; lower pillars
 * bedded into the true dry catch below the wide arena. */
function supports(c:C,r:RoomDef):void{
 for(const x of [39,42]){
  if(at(r,x,8)!=='='||at(r,x,11)!=='#'||at(r,x,9)!=='.'||at(r,x,10)!=='.')continue;
  const u=p(x+.5);post(c,u,p(8)+4,p(11));ink(c,IRON,u-5,p(8)+2,11,5);bolt(c,u,p(8)+4);
 }
 for(const x of [37,48,60,70]){
  if(at(r,x,11)!=='#'||at(r,x,16)!=='#')continue;let free=true;
  for(let y=12;y<16;y++)if(at(r,x,y)!=='.')free=false;if(!free)continue;
  const u=p(x+.5);post(c,u,p(12),p(16));
  const d=x<50?1:-1;stroke(c,DARK,u,p(13.5),u+d*18,p(12),5);stroke(c,WOOD,u,p(13.5),u+d*18,p(12),2);bolt(c,u,p(12)+3);
 }
}
function rewardStand(c:C,r:RoomDef):void{
 const x=61,f=11;if(!dry(r,x-1,x+1,f,3))return;const u=p(x+.5),v=p(f);
 for(const d of [-1,1])post(c,u+d*14,v-12,v);
 ink(c,DARK,u-20,v-14,41,6);ink(c,WOOD,u-19,v-13,39,4);ink(c,CORD,u-18,v-13,37);
 ink(c,DARK,u-16,v-36,33,24);ink(c,WOOD,u-15,v-35,31,22);ink(c,ROCK,u-13,v-33,27,19);
 for(const d of [-1,1])bolt(c,u+d*13,v-33);
}
function shelter(c:C,r:RoomDef):void{
 const x=24,f=30;if(!dry(r,x-1,x+1,f,4))return;const u=p(x+.5),v=p(f);
 for(const d of [-1,1])post(c,u+d*13,v-25,v);
 ink(c,DARK,u-17,v-26,35,5);ink(c,WOOD,u-16,v-25,33,3);ink(c,CORD,u-15,v-25,31);
 for(const d of [-1,1]){stroke(c,DARK,u+d*7,v-24,u+d*7,v-7,4);stroke(c,CORD,u+d*7,v-24,u+d*7,v-7,2);}
 stroke(c,DARK,u-7,v-7,u,v-4,4);stroke(c,CORD,u-7,v-7,u,v-4,2);stroke(c,DARK,u,v-4,u+7,v-7,4);stroke(c,CORD,u,v-4,u+7,v-7,2);
}
function native(c:C,r:RoomDef):void{
 supports(c,r);crack(c,r);rewardStand(c,r);shelter(c,r);
 treads(c,r,73,76,[12,15,18,21,24,27,30,32]);treads(c,r,26,28,[11,13,16,19,22,25,28]);treads(c,r,33,35,[14]);
 wear(c,r,36,72,11);wear(c,r,29,72,16);
}
export function rimRidgeEndArchitecture(room:RoomDef,end:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimRidgeEnd(room),old=isAuthoredRimRidge(room);
 if((!local&&!old)||!ridgeEndLinked(local?room:end,old?room:road))return base;
 return(c,l)=>{if(!local)base?.(c,l);c.save();if(local)native(c,room);else treads(c,room,73,76,[3,5]);c.restore();};
}
