import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimShiftEnd,RIM_SHIFT_END_LAYOUT as L} from '../world/shift-rim-end-route';
import {isAuthoredRimShiftRoad} from '../world/shift-rim-road-route';
import {shiftEndLinked} from '../story/expedition-shift-end-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#31293d',IRON='#594b60',EDGE='#8b798f',WOOD='#695053',COPPER='#ad886a',PALE='#cbb69b',SLATE='#51465d';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function bolt(c:C,x:number,y:number):void{ink(c,DARK,x-3,y-2,7,4);ink(c,COPPER,x-2,y-1,5,2);ink(c,PALE,x-1,y-1,2);}
function leg(c:C,x:number,y:number,v:number):void{if(v-y<3)return;ink(c,DARK,x-4,y,9,v-y);ink(c,IRON,x-3,y+1,7,v-y-1);ink(c,EDGE,x-2,y+1,1,v-y-3);ink(c,DARK,x-6,v-4,13,4);ink(c,WOOD,x-5,v-3,11,3);}
function ladder(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){const u=p(tx+.5),v=p(f);let q=f-1;while(q>=f-4&&at(r,tx,q)==='.')q--;
  if(q>=f-4&&['#','='].includes(at(r,tx,q)??'')){stroke(c,DARK,u,p(q)+4,u,v+4,3);stroke(c,WOOD,u,p(q)+4,u,v+4);bolt(c,u,v+4);}
  else if(at(r,tx+d,f)==='#'){const x=p(tx+(d===1?1:0));stroke(c,DARK,x,v+14,u,v+4,4);stroke(c,WOOD,x,v+14,u,v+4,2);bolt(c,u,v+4);}
 }
}
function suspendedTier(c:C,r:RoomDef):void{
 const [a,b,f]=L.upperTier,roof=L.ceiling[2];if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 // Physical chain mounts to the actual mine ceiling, never a
 // full-height decorative wall or false walkable strip.
 const locations=[a,a+6,a+12,b-10,b-4,b];
 for(const tx of locations){if(at(r,tx,roof)!=='#'||!r.rows.slice(roof+1,f).every(s=>s[tx]==='.'))continue;const u=p(tx+.5),v=p(roof+1),bottom=p(f);
  ink(c,DARK,u-7,v-3,15,5);ink(c,IRON,u-6,v-2,13,3);bolt(c,u,v-1);
  stroke(c,DARK,u,v+2,u,bottom+4,3);for(let n=v+4;n<bottom;n+=5){ink(c,IRON,u-1,n,3,3);ink(c,EDGE,u-1,n,1,2);}
  ink(c,DARK,u-5,bottom,11,6);ink(c,WOOD,u-4,bottom+1,9,4);bolt(c,u,bottom+3);
 }
 // Existing one-way platform already owns the top collision plane.
 // Only bolted wear along its actual lower face, no new adjacent support.
 for(let tx=a;tx<=b;tx++)if(hash2(tx,f,223)>.68){ink(c,DARK,p(tx)+3,p(f)+3,10,3);ink(c,COPPER,p(tx)+5,p(f)+4,6);}
}
function repairCrate(c:C,r:RoomDef,tx:number,f:number):void{
 if(!dry(r,tx-2,tx+2,f,3))return;const x=p(tx+.5),v=p(f);
 for(const d of [-1,1])leg(c,x+d*15,v-7,v);
 // Open spare-material crate, visibly filled; no false locked chest or
 // treasure interaction. Worn braces and stakes emerge from its mouth.
 for(const [dx,h,tilt] of [[-13,28,-5],[-2,33,3],[10,24,6]] as const){const u=x+dx;stroke(c,DARK,u+tilt,v-h,u,v-10,5);stroke(c,WOOD,u+tilt,v-h,u,v-10,3);stroke(c,EDGE,u+tilt,v-h,u,v-12);ink(c,IRON,u+tilt-1,v-h,5,3);}
 ink(c,DARK,x-23,v-19,47,15);ink(c,WOOD,x-22,v-17,45,11);ink(c,EDGE,x-21,v-18,43);ink(c,IRON,x-20,v-13,41,2);
 for(const d of [-1,1]){ink(c,IRON,x+d*15-3,v-17,7,11);bolt(c,x+d*15,v-11);}ink(c,DARK,x-20,v-5,41);
}
function restBench(c:C,r:RoomDef):void{
 const tx=18,f=L.shelter[2];if(!dry(r,tx-2,tx+2,f,3))return;const x=p(tx+.5),v=p(f),y=v-19;
 for(const d of [-1,1])leg(c,x+d*23,y,v);ink(c,DARK,x-29,y-4,59,6);ink(c,WOOD,x-28,y-3,57,4);ink(c,EDGE,x-27,y-4,55);
 // Folded workman's coat and stitched cap, no spare trophy lantern.
 for(let j=0;j<9;j++){const w=j<2?7:j<5?11:14;ink(c,DARK,x-11-w,y-13+j,2*w+1);ink(c,SLATE,x-11-w+1,y-13+j,2*w-1);}
 stroke(c,COPPER,x-11,y-12,x-6,y-6);for(let j=0;j<9;j++){const w=Math.max(2,Math.floor(8*Math.sqrt(Math.max(0,1-((j-8)/8)**2))));ink(c,DARK,x+13-w,y-13+j,2*w+1);ink(c,WOOD,x+13-w+1,y-13+j,2*w-1);}ink(c,DARK,x+3,y-5,21,2);ink(c,EDGE,x+4,y-5,19);
}
function entrySight(c:C,r:RoomDef):void{
 const tx=49,f=L.safeWest[2];if(!dry(r,tx-1,tx+2,f,3))return;const x=p(tx+.5),v=p(f),y=v-34;
 for(const d of [-1,1])leg(c,x+d*13,y+6,v);ink(c,DARK,x-18,y,37,7);ink(c,IRON,x-17,y+1,35,5);ink(c,EDGE,x-16,y+1,33);bolt(c,x-13,y+4);bolt(c,x+13,y+4);
 // Two open shelves of the same material as the real route. These are
 // rear crew storage, not two false platforms outside the collision lane.
 ink(c,DARK,x-15,v-15,31,5);ink(c,WOOD,x-14,v-14,29,4);ink(c,EDGE,x-13,v-14,27);
 stroke(c,DARK,x-10,v-7,x+10,v-27,3);stroke(c,WOOD,x-10,v-7,x+10,v-27);
 ink(c,DARK,x-9,y-8,16,8);ink(c,WOOD,x-8,y-7,14,6);ink(c,COPPER,x-7,y-6,12);ink(c,EDGE,x+6,y-2,8,2);
}
function trophyStand(c:C,r:RoomDef):void{
 const [tx,ty]=L.claim,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f);
 leg(c,x,v-13,v);ink(c,DARK,x-12,v-13,25,5);ink(c,IRON,x-11,v-12,23,4);ink(c,COPPER,x-9,v-13,19);
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,224)>.62){ink(c,DARK,p(x)+2,p(f)-2,11,2);ink(c,IRON,p(x)+3,p(f)-2,9);if(hash2(x,f,225)>.7)ink(c,EDGE,p(x)+5,p(f)-2,4);}}
function local(c:C,r:RoomDef):void{
 for(const f of L.shaftTreads)ladder(c,r,L.shaft[0],L.shaft[1],f);suspendedTier(c,r);restBench(c,r);repairCrate(c,r,35,L.shelter[2]);entrySight(c,r);trophyStand(c,r);
 for(const s of [L.shelter,L.stage,L.safeWest,L.safeEast])wear(c,r,s[0],s[1],s[2]);
}
export function rimShiftEndArchitecture(room:RoomDef,end:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimShiftEnd(room),old=isAuthoredRimShiftRoad(room);
 if((!here&&!old)||!shiftEndLinked(here?room:end,old?room:road))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else ladder(c,room,L.roadTread[0],L.roadTread[1],L.roadTread[2]);c.restore();};
}
