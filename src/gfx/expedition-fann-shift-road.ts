import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimShiftRoad,RIM_SHIFT_ROAD_LAYOUT as L} from '../world/shift-rim-road-route';
import {isAuthoredFannTools} from '../world/fann-tools';
import {shiftRoadLinked} from '../story/expedition-shift-road-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#31293c',IRON='#58495e',EDGE='#877487',WOOD='#6e5555',COPPER='#ad886a',PALE='#cbb69b',SLATE='#4d4357';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function rivet(c:C,u:number,v:number):void{ink(c,DARK,u-2,v-1,5,3);ink(c,COPPER,u-1,v,3);ink(c,PALE,u,v,1);}
function foot(c:C,x:number,y:number,v:number):void{if(v-y<4)return;ink(c,DARK,x-4,y,9,v-y);ink(c,IRON,x-3,y+1,7,v-y-1);ink(c,EDGE,x-2,y+1,1,v-y-3);ink(c,DARK,x-6,v-4,13,4);ink(c,WOOD,x-5,v-3,11,3);}
function ladder(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){const x=p(tx+.5),v=p(f);let upper=f-1;while(upper>=f-4&&at(r,tx,upper)==='.')upper--;
  if(upper>=f-4&&['#','='].includes(at(r,tx,upper)??'')){stroke(c,DARK,x,p(upper)+4,x,v+5,3);stroke(c,WOOD,x,p(upper)+4,x,v+5);rivet(c,x,v+4);}
  else if(at(r,tx+d,f)==='#'){const u=p(tx+(d===1?1:0));stroke(c,DARK,u,v+18,x,v+4,3);stroke(c,WOOD,u,v+18,x,v+4,2);rivet(c,x,v+4);}
 }
}
/** True hanging brackets bolt to actual stone overhead. Once a beam
 * falls the cables remain hanging vertically, never a fake horizontal ledge. */
function beamHang(c:C,r:RoomDef,a:number,b:number,f:number):void{
 const roof=18;if(f!==23||!r.rows[f]?.slice(a,b+1).split('').every(t=>t==='.'))return;
 for(const tx of [a,b]){
  if(at(r,tx,roof)!=='#'||!r.rows.slice(roof+1,f+1).every(s=>s[tx]==='.'))continue;
  const u=p(tx+.5),v=p(roof+1),end=p(f);
  ink(c,DARK,u-6,v-3,13,5);ink(c,IRON,u-5,v-2,11,3);rivet(c,u,v-1);
  stroke(c,DARK,u,v+2,u,end+2,3);
  for(let y=v+3;y<end;y+=5){ink(c,IRON,u-1,y,3,3);ink(c,EDGE,u-1,y,1,2);}
  ink(c,DARK,u-3,end-4,7,4);ink(c,IRON,u-2,end-4,5,3);
 }
}
/** True lower retry slats are held by narrow timber stanchions
 * grounded on the actual catch bed, never an invented traversable crossbar. */
function retryBrace(c:C,r:RoomDef,a:number,b:number,f:number):void{
 const bed=L.catch[2];if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1)||bed<=f+1)return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){
  if(at(r,tx,bed)!=='#'||!r.rows.slice(f+1,bed).every(s=>s[tx]==='.'||s[tx]==='='))continue;
  const x=p(tx+.5)+d*2,v=p(f),ground=p(bed);
  foot(c,x,v+4,ground);ink(c,DARK,x-5,v+3,11,4);ink(c,WOOD,x-4,v+4,9,2);rivet(c,x,v+4);
  // Short diagonal knee entirely below the real slat.
  const length=Math.min(11,p(b-a+1)/3);
  stroke(c,DARK,x,Math.min(ground-6,v+18),x-d*length,v+7,3);
  stroke(c,WOOD,x,Math.min(ground-6,v+18),x-d*length,v+7);
 }
}
function helmet(c:C,x:number,v:number,i:number):void{
 // Worn dome with scalloped brim; cold lamp housing has no fake light.
 for(let j=0;j<11;j++){const w=Math.max(2,Math.floor(9*Math.sqrt(Math.max(0,1-((j-10)/10)**2))));ink(c,DARK,x-w,v-13+j,2*w+1);ink(c,i?IRON:WOOD,x-w+1,v-13+j,2*w-1);if(j>=3&&j<=5)ink(c,EDGE,x-w+2,v-13+j,Math.max(1,w-2));}
 ink(c,DARK,x-12,v-3,25,3);ink(c,COPPER,x-10,v-2,21);ink(c,DARK,x-2,v-10,5,5);ink(c,IRON,x-1,v-9,3,3);ink(c,PALE,x,v-9,1);
}
function helmets(c:C,r:RoomDef):void{
 const tx=67,f=L.restFloor[2];if(!dry(r,tx-2,tx+2,f,4))return;const x=p(tx+.5),v=p(f),y=v-24;
 for(const d of [-1,1])foot(c,x+d*25,y,v);
 ink(c,DARK,x-31,y-4,63,6);ink(c,WOOD,x-30,y-3,61,4);ink(c,EDGE,x-29,y-4,59);
 helmet(c,x-14,y-4,0);helmet(c,x+13,y-4,1);
 stroke(c,DARK,x-18,v-6,x+20,y+3,3);stroke(c,WOOD,x-18,v-6,x+20,y+3);
}
function foldedCoat(c:C,r:RoomDef,linkedCache=false):void{
 const tx=80,f=L.restFloor[2];
 // The new exact linked drop substitutes a genuine one-way tread
 // under the left old bench leg; the right leg still rests on hard rock.
 // Preserve old pixels instead of deleting established rest scenery.
 const linkedRest=linkedCache&&f===13&&r.rows[13]?.slice(76,80)==='===='&&r.rows[13]?.slice(80,82)==='##'&&
   [10,11,12].every(y=>r.rows[y]?.slice(79,82)==='...')&&dry(r,80,81,f,3);
 if(!dry(r,tx-1,tx+1,f,3)&&!linkedRest)return;const x=p(tx+.5),v=p(f);
 foot(c,x-17,v-13,v);foot(c,x+17,v-13,v);ink(c,DARK,x-23,v-17,47,5);ink(c,WOOD,x-22,v-16,45,4);ink(c,EDGE,x-21,v-17,43);
 for(let j=0;j<8;j++){const w=j<2?11:j>5?16:14;ink(c,DARK,x-w,v-25+j,2*w+1);ink(c,SLATE,x-w+1,v-25+j,2*w-1);if(j===3)ink(c,EDGE,x-w+3,v-25+j,w);}
 stroke(c,COPPER,x+1,v-24,x+4,v-18);
}
function coil(c:C,r:RoomDef,tx:number):void{
 const f=L.catch[2];if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f);
 for(let j=0;j<13;j++){const w=Math.max(2,Math.floor(14*Math.sqrt(Math.max(0,1-((j-6)/7)**2))));ink(c,DARK,x-w,v-13+j,2*w+1);ink(c,WOOD,x-w+1,v-13+j,2*w-1);if(j%3===1)ink(c,COPPER,x-w+2,v-13+j,2*w-3);}
 stroke(c,EDGE,x-3,v-11,x+8,v-5);ink(c,DARK,x+12,v-2,11,2);ink(c,WOOD,x+13,v-2,9);
}
function stand(c:C,r:RoomDef):void{
 const [tx,ty]=L.read,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f),y=v-38;
 foot(c,x,y+17,v);ink(c,DARK,x-16,y,33,27);ink(c,IRON,x-15,y+1,31,25);ink(c,SLATE,x-13,y+3,27,21);ink(c,EDGE,x-13,y+3,27);rivet(c,x-14,y+5);rivet(c,x+13,y+5);
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,222)>.63){ink(c,DARK,p(x)+2,p(f)-2,11,2);ink(c,IRON,p(x)+3,p(f)-2,8);if(hash2(x,f,223)>.65)ink(c,EDGE,p(x)+5,p(f)-2,4);}}
function local(c:C,r:RoomDef,linkedCache=false):void{
 for(const f of L.roofTreads)ladder(c,r,L.roof[0],L.roof[1],f);
 for(const f of L.shaftTreads)ladder(c,r,L.shaft[0],L.shaft[1],f);
 for(const f of L.retryTreads)ladder(c,r,L.retry[0],L.retry[1],f);
 for(const s of [...L.good,...L.rotten])beamHang(c,r,s[0],s[1],s[2]);
 for(const s of L.retryLocal)retryBrace(c,r,s[0],s[1],s[2]);
 for(const s of [L.upper,L.restFloor,L.launch,L.ledge,L.catch])wear(c,r,s[0],s[1],s[2]);
 helmets(c,r);foldedCoat(c,r,linkedCache);coil(c,r,19);coil(c,r,47);stand(c,r);
}
export function rimShiftRoadArchitecture(room:RoomDef,road:RoomDef|undefined,tools:RoomDef|undefined,base?:Painter,linkedCache=false):Painter|undefined{
 const here=isAuthoredRimShiftRoad(room),old=isAuthoredFannTools(room);
 if((!here&&!old)||!shiftRoadLinked(here?room:road,old?room:tools))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room,linkedCache);else for(const f of L.toolsTreads)ladder(c,room,L.tools[0],L.tools[1],f);c.restore();};
}
