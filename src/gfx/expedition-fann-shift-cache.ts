import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimShiftCache,RIM_SHIFT_CACHE_LAYOUT as L} from '../world/shift-rim-cache-route';
import {isAuthoredRimShiftRoad} from '../world/shift-rim-road-route';
import {shiftCacheLinked} from '../story/expedition-shift-cache-route';
import {shiftBeamFrame} from './fann-shift-road';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#30283e',IRON='#5b4e66',EDGE='#8d7c90',WOOD='#6d535a',COPPER='#a9896d',PALE='#c5bea9',SLATE='#4c435b',WORN='#77695e';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function rivet(c:C,x:number,y:number):void{ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,PALE,x-1,y-1,1);}
function foot(c:C,x:number,y:number,v:number):void{if(v-y<4)return;ink(c,DARK,x-4,y,9,v-y);ink(c,IRON,x-3,y+1,7,v-y-1);ink(c,EDGE,x-2,y+1,1,v-y-3);ink(c,DARK,x-6,v-4,13,4);ink(c,WOOD,x-5,v-3,11,3);}
function ladder(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){const u=p(tx+.5),v=p(f);let j=f-1;while(j>=f-4&&at(r,tx,j)==='.')j--;
  if(j>=f-4&&['#','='].includes(at(r,tx,j)??'')){stroke(c,DARK,u,p(j)+4,u,v+4,3);stroke(c,WOOD,u,p(j)+4,u,v+4);rivet(c,u,v+4);}
  else if(at(r,tx+d,f)==='#'){const x=p(tx+(d===1?1:0));stroke(c,DARK,x,v+11,u,v+3,3);stroke(c,WOOD,x,v+11,u,v+3);rivet(c,u,v+3);}
 }
}
/** Actual third beam, bolted into real rock over rest. The old quiet
 * observation stand and high mark are grounded/attached to genuine beams,
 * never a newly lit exit or faux ladder. */
function roadMount(c:C,r:RoomDef):void{
 const [a,b,f]=L.beam;if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const tx of [a,b]){const roof=5;if(at(r,tx,roof)!=='#'||!r.rows.slice(roof+1,f).every(s=>s[tx]==='.'))continue;const x=p(tx+.5),y=p(roof+1),v=p(f);
  ink(c,DARK,x-6,y-3,13,5);ink(c,IRON,x-5,y-2,11,3);rivet(c,x,y-1);stroke(c,DARK,x,y+2,x,v+3,3);
  for(let k=y+3;k<v;k+=5){ink(c,IRON,x-1,k,3,3);ink(c,EDGE,x-1,k,1,2);}
 }
 shiftBeamFrame(c,p(a),p(f),p(b-a+1),true,0,0,0);
 const [mx,my]=L.mark,tx=Math.floor(mx),x=p(mx),y=p(my);
 if(at(r,tx,f)==='='&&r.rows.slice(f+1,Math.floor(my)+1).every(s=>s[tx]==='.')){
  stroke(c,DARK,x,p(f)+5,x,y-10,3);stroke(c,WOOD,x,p(f)+5,x,y-10);ink(c,DARK,x-9,y-10,19,19);ink(c,IRON,x-8,y-9,17,17);ink(c,SLATE,x-7,y-8,15,15);
  rivet(c,x-6,y-7);rivet(c,x+6,y+6);
 }
 const [bx,by]=L.brace,[cx,cy]=L.control,roof=5,u=p(bx+.5),v=p(cy+1)-44,q=p(cx+.5);
 if(at(r,bx,roof)==='#'&&r.rows.slice(roof+1,Math.floor(v/TILE)+1).every(s=>s[bx]==='.')&&dry(r,bx,bx,by+1,2)){
  const y0=p(roof+1);ink(c,DARK,u-6,y0-3,13,5);ink(c,IRON,u-5,y0-2,11,3);rivet(c,u,y0-1);stroke(c,DARK,u,y0+2,u,v-5,3);stroke(c,WOOD,u,y0+2,u,v-5);
  ink(c,DARK,q-20,v-5,41,11);ink(c,IRON,q-19,v-4,39,9);ink(c,SLATE,q-18,v-3,37,7);ink(c,EDGE,q-17,v-4,35);
  rivet(c,q-17,v+3);rivet(c,q+17,v+3);
 }
 ladder(c,r,L.roadDrop[0],L.roadDrop[1],L.roadDrop[2]);
}
function surveyTripod(c:C,r:RoomDef):void{
 const tx=24,f=L.upper[2];if(!dry(r,tx-2,tx+2,f,4))return;const x=p(tx+.5),v=p(f),y=v-39;
 for(const d of [-1,1]){stroke(c,DARK,x,y+6,x+d*18,v-3,4);stroke(c,WOOD,x,y+6,x+d*18,v-3,2);stroke(c,EDGE,x,y+7,x+d*18,v-4);ink(c,DARK,x+d*18-3,v-3,7,3);}
 stroke(c,DARK,x,y+6,x,v-2,4);stroke(c,WOOD,x,y+6,x,v-2,2);ink(c,DARK,x-13,y-6,27,12);ink(c,COPPER,x-12,y-5,25,10);ink(c,DARK,x-8,y-3,17,6);ink(c,SLATE,x-7,y-2,15,4);ink(c,PALE,x-6,y-2,12);ink(c,IRON,x+11,y-4,4,8);rivet(c,x,y+7);
}
function surveyRack(c:C,r:RoomDef):void{
 const tx=35,f=L.upper[2];if(!dry(r,tx-2,tx+2,f,4))return;const x=p(tx+.5),v=p(f),y=v-47;
 for(const d of [-1,1])foot(c,x+d*20,y+10,v);
 ink(c,DARK,x-25,y+7,51,6);ink(c,IRON,x-24,y+8,49,4);ink(c,EDGE,x-23,y+8,47);
 ink(c,DARK,x-9,y,8,v-y);ink(c,WOOD,x-8,y+1,6,v-y-1);ink(c,PALE,x-7,y+2,1,v-y-4);
 for(let n=y+3;n<v-6;n+=7)ink(c,COPPER,x-5,n,3);
 stroke(c,DARK,x+5,y+12,x+16,v-2,4);stroke(c,WOOD,x+5,y+12,x+16,v-2,2);for(let n=0;n<4;n++)ink(c,EDGE,x+6+n*2,y+16+n*6,3);
}
function sheetStand(c:C,r:RoomDef):void{
 const [tx,ty]=L.claim,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f);
 foot(c,x,v-13,v);ink(c,DARK,x-16,v-13,33,5);ink(c,WOOD,x-15,v-12,31,3);ink(c,COPPER,x-14,v-13,29);
}
function spareCord(c:C,r:RoomDef):void{
 const tx=52,f=L.lower[2];if(!dry(r,tx-2,tx+2,f,3))return;const x=p(tx+.5),v=p(f);
 for(let j=0;j<13;j++){const w=Math.max(2,Math.floor(16*Math.sqrt(Math.max(0,1-((j-6)/7)**2))));ink(c,DARK,x-w,v-13+j,2*w+1);ink(c,WORN,x-w+1,v-13+j,2*w-1);if(j%3===1)ink(c,COPPER,x-w+2,v-13+j,2*w-3);}
 stroke(c,EDGE,x-6,v-11,x+8,v-4);ink(c,DARK,x+12,v-2,11,2);ink(c,WOOD,x+13,v-2,9);
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,224)>.65){ink(c,DARK,p(x)+2,p(f)-2,11,2);ink(c,IRON,p(x)+3,p(f)-2,8);}}
function local(c:C,r:RoomDef):void{
 for(const f of L.roofTreads)ladder(c,r,L.roof[0],L.roof[1],f);for(const f of L.shaftTreads)ladder(c,r,L.shaft[0],L.shaft[1],f);
 for(const s of [L.upper,L.east,L.lower])wear(c,r,s[0],s[1],s[2]);surveyTripod(c,r);surveyRack(c,r);sheetStand(c,r);spareCord(c,r);
}
export function rimShiftCacheArchitecture(room:RoomDef,cache:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimShiftCache(room),old=isAuthoredRimShiftRoad(room);
 if((!here&&!old)||!shiftCacheLinked(here?room:cache,old?room:road))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else roadMount(c,room);c.restore();};
}
