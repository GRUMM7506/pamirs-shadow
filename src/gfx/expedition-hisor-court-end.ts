import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimCourtEnd,RIM_COURT_END_LAYOUT as L} from '../world/court-rim-end-route';
import {isAuthoredRimCourtRoad} from '../world/court-rim-road-route';
import {courtEndLinked} from '../story/expedition-court-end-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#402931',WOOD='#694741',IRON='#75656a',COPPER='#aa815e',PALE='#d6b89a',CLAY='#915d50',SILT='#987161',LIME='#b1a08d',CLOTH='#526c66',WEFT='#c3a383';
const MASONRY=['#64433f','#735048','#855c50','#9a6f5c'] as const;
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
 for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;
}
function rivet(c:C,x:number,y:number):void{ink(c,DARK,x-3,y-2,7,5);ink(c,IRON,x-2,y-1,5,3);ink(c,COPPER,x-1,y-1,2);}
function post(c:C,x:number,y:number,v:number):void{
 if(v-y<5)return;ink(c,DARK,x-5,y,11,v-y);ink(c,CLAY,x-4,y+1,9,v-y-2);ink(c,SILT,x-3,y+2,1,v-y-4);
 for(let k=y+8;k<v-4;k+=12){ink(c,DARK,x-4,k,9,2);ink(c,LIME,x-3,k+2,4);}
 ink(c,DARK,x-7,v-5,15,5);ink(c,MASONRY[1],x-6,v-4,13,3);ink(c,LIME,x-5,v-4,11);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 const v=p(f);
 for(const [tx,d] of [[a,-1],[b,1]] as const){
  const x=p(tx+.5);
  if(at(r,tx+d,f)==='#'){const u=p(tx+(d===1?1:0));stroke(c,DARK,u,v+13,x,v+3,4);stroke(c,WOOD,u,v+13,x,v+3,2);rivet(c,x,v+3);}
  else{
   let y=f-1;while(y>=f-4&&at(r,tx,y)==='.')y--;
   if(y>=f-4&&['#','='].includes(at(r,tx,y)??'')){stroke(c,DARK,x,p(y)+4,x,v+4,3);stroke(c,COPPER,x,p(y)+4,x,v+4);rivet(c,x,v+4);}
  }
 }
}
function roadCollar(c:C,r:RoomDef):void{
 for(const s of [L.roadTop,...L.roadTreads])tread(c,r,s[0],s[1],s[2]);
}
/** Authentic mirror is suspended from the same actual masonry bearing
 * as the one existing native anchor. Actor draws disk and ray only. */
function mirrorMount(c:C,r:RoomDef):void{
 const [tx,ty]=L.ring,[rx,ry]=L.ringRoof,[mx,my]=L.mirror;
 if(tx!==rx||mx!==tx||at(r,tx,ry)!=='#'||!r.rows.slice(ry+1,ty+1).every(s=>s[tx]==='.')||r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length!==1)return;
 const x=p(tx+.5),top=p(ry+1),y=p(my+.5),end=p(ty+.5)-4;
 ink(c,DARK,x-11,top-2,23,9);ink(c,MASONRY[1],x-10,top-1,21,7);ink(c,CLAY,x-9,top-1,19,2);ink(c,IRON,x-6,top+2,13,4);
 rivet(c,x-7,top+4);rivet(c,x+7,top+4);
 stroke(c,DARK,x,top+6,x,end,4);
 for(let k=top+7;k<end-2;k+=6){ink(c,IRON,x-1,k,3,4);ink(c,COPPER,x-2,k+1,1,3);}
 // Actual horizontal bearing behind mirror: diagonal struts terminate
 // at the roof cap and disk axle, never through distant walls.
 for(const d of [-1,1]){
  stroke(c,DARK,x+d*7,top+5,x+d*13,y,3);stroke(c,WOOD,x+d*7,top+5,x+d*13,y,1);
  ink(c,DARK,x+d*13-3,y-3,7,7);ink(c,COPPER,x+d*13-2,y-2,5,5);
 }
 ink(c,DARK,x-3,end-4,7,4);ink(c,IRON,x-2,end-3,5,3);
}
function sourceMount(c:C,r:RoomDef):void{
 const [tx,ty]=L.source;if(at(r,tx-1,ty)!=='#'||at(r,tx,ty)!=='.')return;
 const x=p(tx),y=p(ty+.5);
 // A worn edge receiving ordinary ambient light, bolted to existing
 // stone. The actor alone may draw its actual verified reflected ray.
 ink(c,DARK,x,y-7,8,15);ink(c,MASONRY[1],x+1,y-6,6,13);
 ink(c,COPPER,x+4,y-5,3,11);ink(c,LIME,x+5,y-3,3,7);rivet(c,x+2,y-7);
}
function balcony(c:C,r:RoomDef):void{
 const [a,b,f]=L.ledge,bed=L.catch[2];if(!dry(r,a,b,f)||bed<=f+2)return;
 for(const tx of [a,b]){
  if(at(r,tx,bed)!=='#'||!r.rows.slice(f+1,bed).every(s=>s[tx]==='.'||s[tx]==='='))continue;
  const x=p(tx+.5),y=p(f+1),v=p(bed);post(c,x,y,v);
  const d=tx===a?1:-1;stroke(c,DARK,x,y+22,x+d*18,y+4,4);stroke(c,WOOD,x,y+22,x+d*18,y+4,2);rivet(c,x+d*18,y+4);
 }
}
/** The actual sign and actual chest share the supported balcony.
 * Opaque blank brass plaque before the optical witness. */
function claimStand(c:C,r:RoomDef):void{
 const [gx,gy]=L.glyph,[cx,cy]=L.claim,f=cy+1;
 if(!dry(r,gx,gx,f,3)||!dry(r,cx-1,cx+1,f,3))return;
 const u=p(gx+.5),y=p(gy+.5),v=p(f),x=p(cx+.5);
 post(c,u,y+9,v);ink(c,DARK,u-11,y-10,23,21);ink(c,CLAY,u-10,y-9,21,19);
 ink(c,MASONRY[1],u-8,y-7,17,15);ink(c,LIME,u-8,y-7,17);rivet(c,u-9,y-7);rivet(c,u+9,y+7);
 // Closed copper-bound cedar box on actual stone feet. No glowing reward.
 ink(c,DARK,x-17,v-18,35,18);ink(c,WOOD,x-16,v-17,33,14);
 for(let j=0;j<3;j++)ink(c,CLAY,x-15,v-16+j*4,31,3);
 for(const d of [-1,1]){
  ink(c,DARK,x+d*11-2,v-18,5,15);ink(c,COPPER,x+d*11-1,v-17,3,13);ink(c,PALE,x+d*11-1,v-16,2,1);
 }
 ink(c,DARK,x-18,v-19,37,5);ink(c,CLAY,x-16,v-18,33,3);ink(c,LIME,x-16,v-18,30);
 ink(c,DARK,x-4,v-15,9,8);ink(c,COPPER,x-3,v-14,7,6);ink(c,DARK,x-1,v-12,3,3);
 for(const d of [-1,1])ink(c,DARK,x+d*13-2,v-3,5,3);
}
function vista(c:C,r:RoomDef):void{
 const [tx,ty]=L.vista,f=ty+1;if(!dry(r,tx-4,tx+4,f,5))return;
 const x=p(tx+.5),v=p(f),top=v-62,w=50;
 // Real depth-filled arched garden overlook, not a walkable doorway.
 for(let j=-w;j<=w;j++){
  const rise=Math.floor(14*Math.sqrt(Math.max(0,1-(j/(w+1))**2)));
  for(let k=-rise;k<32;k++){
   const u=x+j,y=top+k;if(at(r,Math.floor(u/TILE),Math.floor(y/TILE))!=='.')continue;
   ink(c,k< -rise+2||Math.abs(j)>=w-1?DARK:'#9a7775',u,y,1);
  }
 }
 for(let j=-w+3;j<=w-3;j++){
  const h=Math.max(2,Math.round(19+7*Math.sin(j*.12)+3*Math.sin(j*.33)));
  for(let k=0;k<h;k++){
   const u=x+j,y=top+29-h+k;if(at(r,Math.floor(u/TILE),Math.floor(y/TILE))==='.')ink(c,k<2?'#c0a193':'#76585b',u,y,1);
  }
 }
 for(const [j,h] of [[-34,16],[-20,12],[17,20],[31,14]] as const){
  for(let k=0;k<h;k++){const span=Math.max(1,Math.floor((k+2)/4));ink(c,'#52605a',x+j-span,top+30-h+k,2*span+1);}
  ink(c,WOOD,x+j,top+29,1,3);
 }
 for(const d of [-1,1]){post(c,x+d*w,top+3,v);stroke(c,DARK,x+d*w,top+30,x+d*(w-15),top+41,3);stroke(c,WOOD,x+d*w,top+30,x+d*(w-15),top+41);}
 ink(c,DARK,x-w-2,top+31,2*w+5,5);ink(c,LIME,x-w,top+31,2*w+1,2);
}
function garden(c:C,r:RoomDef):void{
 const [tx,ty]=L.garden,f=ty+1;if(!dry(r,tx-2,tx+2,f,4))return;
 const x=p(tx+.5),v=p(f);
 // Two old planted clay vessels, with gently varied, noninteractive leaves.
 for(const [d,h] of [[-1,28],[1,21]] as const){
  const u=x+d*17;
  for(let k=0;k<h;k++){
   const w=Math.max(1,Math.floor(k/5)+1);ink(c,CLOTH,u-w,v-14-h+k,2*w+1);
   if(k%4===0)ink(c,WEFT,u,v-14-h+k,1);
  }
  ink(c,WOOD,u-1,v-20,3,7);
  for(let k=0;k<13;k++){
   const w=Math.max(3,9-Math.floor(k/2));ink(c,DARK,u-w,v-13+k,2*w+1);ink(c,CLAY,u-w+1,v-13+k,2*w-1);
   if(k===2||k===8)ink(c,SILT,u-w+2,v-13+k,2*w-3);
  }
  ink(c,DARK,u-10,v-14,21,3);ink(c,LIME,u-9,v-13,19);ink(c,MASONRY[1],u-7,v-2,15,2);
 }
}
function worn(c:C,r:RoomDef,a:number,b:number,f:number):void{
 for(let tx=a;tx<=b;tx++)if(dry(r,tx,tx,f)&&hash2(tx,f,229)>.57){const x=p(tx)+2,v=p(f);ink(c,DARK,x,v-2,12,2);ink(c,SILT,x+1,v-2,10);if(hash2(tx,f,230)>.61)ink(c,LIME,x+3,v-2,4);}
}
function local(c:C,r:RoomDef):void{
 for(const f of L.shaftTreads)tread(c,r,L.shaft[0],L.shaft[1],f);
 tread(c,r,L.retry[0],L.retry[1],L.retry[2]);
 mirrorMount(c,r);sourceMount(c,r);balcony(c,r);claimStand(c,r);vista(c,r);garden(c,r);
 for(const s of [L.west,L.upper,L.entry,L.launch,L.ledge,L.catch])worn(c,r,s[0],s[1],s[2]);
}
export function rimCourtEndArchitecture(room:RoomDef,end:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimCourtEnd(room),old=isAuthoredRimCourtRoad(room);
 if((!here&&!old)||!courtEndLinked(here?room:end,old?room:road))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else roadCollar(c,room);c.restore();};
}
