import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {RIM_RIDGE_LAYOUT as L,isAuthoredRimRidge} from '../world/ridge-route';
import {AVALANCHE_RIBS_ROOM} from '../world/expedition-avalanche-ribs';
import {ridgeLinked} from '../story/expedition-ridge-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const DARK='#39413d',ROCK='#66756b',PALE='#b0b8a6',WOOD='#88715b',CORD='#ad9c80',IRON='#58615d';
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
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,353)>.45){const u=p(x),v=p(f);ink(c,DARK,u+2,v-2,11,2);ink(c,ROCK,u+4,v-3,7);if(hash2(x,f,359)>.75)ink(c,PALE,u+6,v-3,3);}}
/** Two actual durable rough stone strips; no fake wall holds. */
function strip(c:C,r:RoomDef,[x,a,b]:readonly[number,number,number],d:1|-1):void{
 const u=p(x+(d===1?1:0));
 for(let y=a;y<=b;y++)if(at(r,x,y)==='#'&&at(r,x+d,y)==='.'){
  const v=p(y),l=d===1?u:u-4;
  ink(c,DARK,l,v,4,16);ink(c,ROCK,l+(d===1?1:0),v+1,3,14);
  for(let i=0;i<3;i++){const k=(y*11+i*5)%13;ink(c,PALE,l+(d===1?2:0),v+k,1,2);}
 }
}
function shelter(c:C,r:RoomDef):void{
 const tx=33,f=30;if(!dry(r,tx-2,tx+2,f,4))return;const u=p(tx+.5),v=p(f);
 for(const d of [-1,1])post(c,u+d*18,v-30,v);
 ink(c,DARK,u-22,v-31,45,6);ink(c,WOOD,u-21,v-30,43,4);ink(c,CORD,u-20,v-30,41);
 stroke(c,DARK,u-12,v-34,u+9,v-46,6);stroke(c,IRON,u-12,v-34,u+9,v-46,3);
 stroke(c,DARK,u-6,v-34,u+15,v-42,5);stroke(c,WOOD,u-6,v-34,u+15,v-42,3);
}
function native(c:C,r:RoomDef):void{
 strip(c,r,L.leftWall,1);strip(c,r,L.rightWall,-1);treads(c,r,L.shaft[0],L.shaft[1],L.shaftTreads);
 for(const sp of [L.launch,L.finish,L.catch])wear(c,r,sp[0],sp[1],sp[2]);
 shelter(c,r);
}
export function rimRidgeArchitecture(room:RoomDef,road:RoomDef|undefined,ribs:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimRidge(room),old=room.id===AVALANCHE_RIBS_ROOM;
 if((!local&&!old)||!ridgeLinked(local?room:road,old?room:ribs))return base;
 return(c,l)=>{if(!local)base?.(c,l);c.save();if(local)native(c,room);else treads(c,room,L.ribs[0],L.ribs[1],L.ribsTreads);c.restore();};
}
