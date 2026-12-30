import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {RIM_RIDGE_CACHE_LAYOUT as L,isAuthoredRimRidgeCache} from '../world/ridge-cache-route';
import {isAuthoredRimRidge} from '../world/ridge-route';
import {ridgeCacheLinked} from '../story/expedition-ridge-cache-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const DARK='#37413d',ROCK='#67736b',WOOD='#88715b',CORD='#b8a180',PALE='#b0b8a6',IRON='#5b635d';
const p=(u:number)=>Math.round(u*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,n=2):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function bolt(c:C,x:number,y:number):void{ink(c,DARK,x-2,y-2,5,5);ink(c,IRON,x-1,y-1,3,3);ink(c,PALE,x-1,y-1,2);}
function post(c:C,x:number,y:number,f:number):void{if(f-y<6)return;ink(c,DARK,x-4,y,9,f-y);ink(c,WOOD,x-3,y+1,7,f-y-1);ink(c,CORD,x-2,y+2,1,f-y-5);ink(c,DARK,x-6,f-4,13,4);ink(c,ROCK,x-5,f-3,11,3);}
function treads(c:C,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
 for(const f of fs)for(let x=a;x<=b;){if(at(r,x,f)!=='='){x++;continue;}const l=x;while(x<=b&&at(r,x,f)==='=')x++;const h=x-1,v=p(f);
  for(const [tx,d] of [[l,-1],[h,1]] as const){const u=p(tx+(d===1?1:0));
   if(at(r,tx+d,f)==='#'){stroke(c,DARK,u,v+19,u-d*17,v+4,4);stroke(c,WOOD,u,v+18,u-d*17,v+4,2);bolt(c,u-d*5,v+5);}
   else{let y=f-1;while(y>=f-3&&at(r,tx,y)==='.')y--;if(y>=f-3&&['#','='].includes(at(r,tx,y)??'')){const x0=p(tx+.5);stroke(c,DARK,x0,p(y)+4,x0,v+4,3);stroke(c,CORD,x0,p(y)+4,x0,v+4);bolt(c,x0,v+4);}}
  }
 }
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,379)>.42){const u=p(x),v=p(f);ink(c,DARK,u+2,v-2,11,2);ink(c,ROCK,u+4,v-3,7);if(hash2(x,f,383)>.75)ink(c,CORD,u+6,v-3,3);}}
function roadSeam(c:C,r:RoomDef):void{
 const [x,a,b]=L.grip,u=p(x);
 for(let y=a;y<=b;y++)if(at(r,x,y)==='#'&&at(r,x-1,y)==='.'){const v=p(y);ink(c,DARK,u-4,v,4,16);ink(c,ROCK,u-3,v+1,2,14);}
 const [l,h,f]=L.roadLip;if(!dry(r,l,h,f,1))return;const v=p(f);
 // A few worn hoof chips taper toward the true hidden seam, without
 // luminous outlines or showing loot/neighbor art.
 for(const tx of [l,l+1,h]){const x0=p(tx)+5;stroke(c,DARK,x0,v-4,x0+3,v-2,2);stroke(c,CORD,x0,v-5,x0+2,v-3);ink(c,CORD,x0+6,v-4,2);}
}
function tray(c:C,r:RoomDef):void{
 const [tx,ty]=L.claim,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;const u=p(tx+.5),v=p(f);
 for(const d of [-1,1])post(c,u+d*14,v-12,v);
 ink(c,DARK,u-20,v-14,41,6);ink(c,WOOD,u-19,v-13,39,4);ink(c,CORD,u-18,v-13,37);
}
function rack(c:C,r:RoomDef):void{
 const tx=37,f=26;if(!dry(r,tx-2,tx+2,f,4))return;const u=p(tx+.5),v=p(f),y=v-44;
 for(const d of [-1,1])post(c,u+d*21,y,v);ink(c,DARK,u-25,y-2,51,5);ink(c,CORD,u-24,y-1,49,2);
 for(const [dx,h] of [[-10,29],[9,34]] as const){const x=u+dx;stroke(c,DARK,x-4,y+4,x-4,y+h-4,4);stroke(c,CORD,x-4,y+4,x-4,y+h-4,2);stroke(c,DARK,x+4,y+4,x+4,y+h-4,4);stroke(c,CORD,x+4,y+4,x+4,y+h-4,2);stroke(c,DARK,x-4,y+h-4,x,y+h,4);stroke(c,CORD,x-4,y+h-4,x,y+h,2);stroke(c,DARK,x,y+h,x+4,y+h-4,4);stroke(c,CORD,x,y+h,x+4,y+h-4,2);}
}
function native(c:C,r:RoomDef):void{
 treads(c,r,L.shaft[0],L.shaft[1],L.shaftTreads);for(const sp of [L.eastBank,L.middleBank,L.westBank])wear(c,r,sp[0],sp[1],sp[2]);tray(c,r);rack(c,r);
}
export function rimRidgeCacheArchitecture(room:RoomDef,cache:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimRidgeCache(room),old=isAuthoredRimRidge(room);
 if((!local&&!old)||!ridgeCacheLinked(local?room:cache,old?room:road))return base;
 return(c,l)=>{if(!local)base?.(c,l);c.save();if(local)native(c,room);else roadSeam(c,room);c.restore();};
}
