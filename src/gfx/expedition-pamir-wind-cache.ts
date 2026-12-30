import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimWindCache,RIM_WIND_CACHE_LAYOUT as L} from '../world/wind-rim-cache-route';
import {isAuthoredRimWindRoad} from '../world/wind-rim-road-route';
import {windCacheLinked} from '../story/expedition-wind-cache-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#292f40',IRON='#53627c',STEEL='#a1adc3',SNOW='#dbe4e8',HEMP='#bea28a',WOOD='#6b5557',HIDE='#88715e',RUST='#8e454f',BLUE='#567688',EDGE='#a28f7e';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
 for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;
}
function rivet(c:C,x:number,y:number):void{ink(c,DARK,x-3,y-2,7,5);ink(c,IRON,x-2,y-1,5,3);ink(c,STEEL,x-1,y-1,2);}
function post(c:C,x:number,y:number,v:number):void{
 if(v-y<4)return;ink(c,DARK,x-4,y,9,v-y);ink(c,WOOD,x-3,y+1,7,v-y-1);
 ink(c,EDGE,x-2,y+2,1,v-y-3);ink(c,DARK,x-6,v-4,13,4);ink(c,IRON,x-5,v-3,11,3);
}
function ladder(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){
  const x=p(tx+.5),v=p(f),side=tx+d;
  if(at(r,side,f)==='#'){const u=p(tx+(d===1?1:0));stroke(c,DARK,u,v+13,x,v+4,3);stroke(c,WOOD,u,v+13,x,v+4);rivet(c,x,v+4);}
  else{
   let y=f-1;while(y>=f-4&&at(r,tx,y)==='.')y--;
   if(y>=f-4&&['#','='].includes(at(r,tx,y)??'')){
    stroke(c,DARK,x,p(y)+4,x,v+4,3);stroke(c,HEMP,x,p(y)+4,x,v+4);rivet(c,x,v+4);
   }
  }
 }
}
/** A plain iron mount into actual rock, with a separate narrow tether
 * for the actor's red strap. The native ring sprite remains the only
 * hook target; no light or secondary painted ring. */
function roadRing(c:C,r:RoomDef):void{
 const [tx,ty]=L.ring,[rx,roof]=L.ringRoof,[sx,sy]=L.strap;
 if(rx!==tx||at(r,tx,roof)!=='#'||!r.rows.slice(roof+1,ty+1).every(row=>row[tx]==='.')||r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length!==1)return;
 const x=p(tx+.5),top=p(roof+1),end=p(ty+.5)-4;
 ink(c,DARK,x-7,top-2,15,7);ink(c,IRON,x-6,top-1,13,5);ink(c,STEEL,x-5,top-1,11);rivet(c,x-5,top+3);rivet(c,x+5,top+3);
 stroke(c,DARK,x,top+4,x,end,4);
 for(let y=top+5;y<end;y+=6){ink(c,IRON,x-1,y,3,4);ink(c,STEEL,x-2,y+1,1,3);}
 if(sx===tx&&r.rows.slice(roof+1,sy+1).every(row=>row[sx]==='.')){
  // Strap tether branches around the ring's actual native ellipse.
  const u=p(sx+.5),v=p(sy+.5);stroke(c,DARK,x+5,top+3,x+6,v-8,2);stroke(c,HEMP,x+6,top+4,x+6,v-8);
  stroke(c,DARK,x+6,v-8,u,v,2);stroke(c,HEMP,x+6,v-8,u,v);
 }
}
function roadMount(c:C,r:RoomDef):void{
 roadRing(c,r);
 ladder(c,r,L.shelf[0],L.shelf[1],L.shelf[2]);
 ladder(c,r,L.roadTread[0],L.roadTread[1],L.roadTread[2]);
 // A local bare scuff under the real strap, on hard snow-covered floor.
 const [tx,]=L.strap,f=11;
 if(dry(r,tx-1,tx+1,f)){
  const v=p(f),x=p(tx+.5);
  for(let j=-15;j<=15;j++){const h=Math.max(1,Math.round(3*Math.sqrt(Math.max(0,1-(j/16)**2))));ink(c,'#4b5666',x+j,v-h,1,h);if(j%5===1)ink(c,IRON,x+j,v-h,1);}
 }
}
/** Supplies in the upper back room, supported by actual stone. A low
 * rack of spare climbing straps and rope, not another reward chest. */
function supply(c:C,r:RoomDef):void{
 const [a,,f]=L.upper,tx=a+2;if(!dry(r,tx-2,tx+2,f,4))return;
 const x=p(tx+.5),v=p(f),top=v-39;
 for(const d of [-1,1])post(c,x+d*24,top,v);
 ink(c,DARK,x-32,top,65,7);ink(c,WOOD,x-31,top+1,63,5);ink(c,EDGE,x-30,top+1,60);
 for(let i=0;i<3;i++){
  const u=x-14+i*14;ink(c,DARK,u-3,top+6,7,25);ink(c,i===1?RUST:HIDE,u-2,top+7,5,23);
  ink(c,HEMP,u-2,top+9,5);ink(c,IRON,u-4,top+26,9,5);ink(c,DARK,u-2,top+27,5,3);
 }
 // The spare hemp coil sits on the floor, clearly distinct from claim.
 for(let j=0;j<13;j++){const w=Math.max(2,Math.floor(16*Math.sqrt(Math.max(0,1-((j-6)/7)**2))));ink(c,DARK,x-w,v-13+j,2*w+1);ink(c,HIDE,x-w+1,v-13+j,2*w-1);if(j%3===1)ink(c,HEMP,x-w+2,v-13+j,2*w-3);}
}
function lowerSupplies(c:C,r:RoomDef):void{
 const [a,,f]=L.lower,tx=a+2;if(!dry(r,tx-1,tx+1,f,3))return;
 const x=p(tx+.5),v=p(f);
 // Short grounded crates of dry kindling beneath the snow lip.
 ink(c,DARK,x-19,v-4,39,4);ink(c,WOOD,x-18,v-4,37,3);
 for(const d of [-1,1]){
  const u=x+d*9;ink(c,DARK,u-8,v-18,17,14);ink(c,WOOD,u-7,v-17,15,12);
  ink(c,EDGE,u-6,v-16,13);ink(c,IRON,u-6,v-9,13,2);ink(c,HEMP,u-5,v-8,11);
 }
}
function claimBag(c:C,r:RoomDef):void{
 const [tx,ty]=L.claim,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;
 const x=p(tx+.5),v=p(f);
 // Real fabric sack strapped to a thin grounded storage pallet.
 ink(c,DARK,x-21,v-4,43,4);ink(c,WOOD,x-20,v-4,41,3);ink(c,EDGE,x-19,v-4,39);
 for(let j=0;j<23;j++){
  const w=j<3?9:Math.min(17,10+Math.floor(j*.7));ink(c,DARK,x-w,v-27+j,2*w+1);
  ink(c,HIDE,x-w+1,v-27+j,2*w-1);
  if(j>=3&&j<19){ink(c,EDGE,x-w+3,v-27+j,2);ink(c,WOOD,x+w-4,v-27+j,2);}
 }
 ink(c,HEMP,x-9,v-25,19,2);ink(c,DARK,x-2,v-28,5,5);
 // Actual bag has a dark patch-shaped seam; earned badge overlays only
 // from the claim actor, never statically previewed.
 ink(c,WOOD,x-9,v-27,19,19);ink(c,DARK,x-8,v-26,17,17);
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{
 for(let tx=a;tx<=b;tx++)if(dry(r,tx,tx,f)&&hash2(tx,f,227)>.60){
  const x=p(tx)+3,v=p(f);ink(c,DARK,x,v-3,5,2);ink(c,IRON,x+1,v-3,3);ink(c,DARK,x+7,v-1,5,1);
 }
}
/** A tiny shutterless rock window in the actual upper cache back wall;
 * snow silhouettes are decorative depth, bounded to real dry air. */
function vista(c:C,r:RoomDef):void{
 const [,b,f]=L.upper,tx=b-4;
 if(!dry(r,tx-3,tx+3,f,5))return;
 const x=p(tx+.5),v=p(f),top=v-62;
 for(let j=-40;j<=40;j++){
  const rise=Math.floor(12*Math.sqrt(Math.max(0,1-(j/41)**2)));
  for(let k=-rise;k<32;k++){
   const u=x+j,y=top+k;
   if(at(r,Math.floor(u/TILE),Math.floor(y/TILE))!=='.')continue;
   ink(c,k< -rise+2||Math.abs(j)>=39?DARK:'#40556c',u,y,1);
  }
 }
 for(let j=-37;j<=37;j++){
  const h=Math.max(1,Math.round(18+9*Math.sin(j*.18)+4*Math.sin(j*.31))),u=x+j;
  for(let k=0;k<h;k++){
   const y=top+30-h+k;if(at(r,Math.floor(u/TILE),Math.floor(y/TILE))==='.')ink(c,k<3?SNOW:BLUE,u,y,1);
  }
 }
 // Back-wall sill and timber jambs visibly rooted at floor below.
 for(const d of [-1,1]){
  post(c,x+d*39,top+3,v);
  stroke(c,DARK,x+d*39,top+30,x+d*26,top+40,3);stroke(c,WOOD,x+d*39,top+30,x+d*26,top+40);
 }
 ink(c,DARK,x-41,top+31,83,5);ink(c,IRON,x-39,top+31,79,2);
}
function local(c:C,r:RoomDef):void{
 for(const f of L.shaftTreads)ladder(c,r,L.shaft[0],L.shaft[1],f);
 for(const s of [L.upper,L.lower])wear(c,r,s[0],s[1],s[2]);supply(c,r);lowerSupplies(c,r);claimBag(c,r);vista(c,r);
}
export function rimWindCacheArchitecture(room:RoomDef,cache:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimWindCache(room),old=isAuthoredRimWindRoad(room);
 if((!here&&!old)||!windCacheLinked(here?room:cache,old?room:road))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else roadMount(c,room);c.restore();};
}
