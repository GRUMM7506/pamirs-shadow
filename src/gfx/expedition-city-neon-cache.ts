import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Paint=(c:C,l:SceneGlow[])=>void;
type Span=readonly [left:number,right:number,floor:number];
type Socket=readonly [x:number,floor:number];
export type NeonCacheArtLayout={
 readonly roadSign:readonly [x:number,y:number,roof:number];
 readonly roadTread:Span;
 readonly workshopTreads:readonly Span[];
 readonly window:Socket;
 readonly racks:readonly Socket[];
 readonly bench:Socket;
 readonly plate:Socket;
};
export const NEON_CACHE_ART:NeonCacheArtLayout={
 roadSign:[22,8,4],roadTread:[25,27,7],
 workshopTreads:[11,13,16,19,22,25].map(f=>[22,26,f] as const),
 window:[10,11],racks:[[15,11],[33,11]],bench:[43,11],plate:[48,11],
};
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
const DARK='#1c142b',INK='#2e243a',TRIM='#604451',COPPER='#94605d',ROSE='#aa627c',EMBER='#d6a477',GLASS='#4c626e',PALE='#9db2ad';
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function clear(r:RoomDef,l:number,t:number,h:number,b:number){for(let y=t;y<=b;y++)for(let x=l;x<=h;x++)if(at(r,x,y)!=='.')return false;return true;}
function dry(r:RoomDef,l:number,h:number,f:number,n=1){if(!clear(r,l,f-n,h,f-1))return false;for(let x=l;x<=h;x++)if(at(r,x,f)!=='#')return false;return true;}
function isRoad(r:RoomDef){return r.id==='rim_neon_road'&&r.x===14&&r.y===2&&r.w===2&&r.h===3&&r.footprint?.join('/')==='10/11/01';}
function isCache(r:RoomDef){return r.id==='rim_neon_cache'&&r.x===15&&r.y===1&&r.w===2&&r.h===2&&r.footprint?.join('/')==='11/10'&&r.secret===true;}
export function neonCacheReflectionMounted(r:RoomDef,m=NEON_CACHE_ART.roadSign){
 const [x,y,t]=m;
 return isRoad(r)&&at(r,x,t)==='#'&&clear(r,x, t+1,x,y)&&clear(r,x-1,y-1,x+1,y+1);
}
function roadSign(c:C,r:RoomDef,m:NeonCacheArtLayout['roadSign']){
 if(!neonCacheReflectionMounted(r,m))return;
 const[x,y,t]=m,u=px(x+.5),v=px(y+.5),a=px(t+1);
 // Broken unplugged rooftop notice: narrow roof hung bracket and matte glass.
 // A finite closed panel, not a door, portal or hidden neighbor preview.
 ink(c,DARK,u-4,a,9,5);ink(c,COPPER,u-3,a+1,7,2);
 seg(c,DARK,u,a+3,u,v-11,4);seg(c,TRIM,u,a+3,u,v-11,2);
 for(let i=a+10;i<v-12;i+=12)ink(c,COPPER,u-2,i,5,2);
 ink(c,DARK,u-17,v-13,35,25);ink(c,TRIM,u-16,v-12,33,23);
 ink(c,'#303644',u-14,v-10,29,19);
 // Uneven dust, cold edge and tiny unplugged lamp socket; no neon lighting.
 for(let j=0;j<6;j++){const z=hash2(x,j,242);ink(c,'#3f3b49',u-12+Math.floor(z*21),v-9+j*3,3,1);}
 ink(c,'#55515d',u-13,v-9,26,1);ink(c,INK,u-13,v+7,26,1);
 ink(c,DARK,u+15,v-3,3,6);ink(c,COPPER,u+16,v-1,1);
}
function tread(c:C,r:RoomDef,[l,h,f]:Span){
 if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
 const y=px(f);
 for(const[tx,d] of [[l,-1],[h,1]] as const){
  if(at(r,tx+d,f)!=='#'||at(r,tx,f+1)!=='.')continue;
  const x=px(tx+(d>0?1:0)),u=px(tx+.5);
  seg(c,DARK,x+d*2,y+13,u,y+4,4);seg(c,TRIM,x+d*2,y+12,u,y+4,2);
  ink(c,COPPER,u-2,y+3,4,2);
 }
}
function highSlat(c:C,r:RoomDef,[l,h,f]:Span){
 if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
 const y=px(f);
 // Real short maintenance slat hangs from actual ceiling, no fake platform on glass.
 for(const x of [l,h]){
   let t=f-1;while(t>=f-4&&at(r,x,t)==='.')t--;
   if(t<f-4||at(r,x,t)!=='#')continue;
   const u=px(x+.5),a=px(t+1);
   seg(c,DARK,u,a,u,y+3,3);seg(c,TRIM,u,a,u,y+3);
   ink(c,COPPER,u-2,y+3,4,2);
 }
}
/** Reflection depends only on native current viewer angle/distance/heading.
 * Show an abstract tiny warm starting-roof window grid, not the actual room
 * beyond hidden boundary. No glow or independent timing, survives Low. */
export function drawNeonCacheReflection(c:C,r:RoomDef,visible:boolean,camX:number,camY:number,m=NEON_CACHE_ART.roadSign){
 if(!visible||!neonCacheReflectionMounted(r,m))return;
 const[x,y]=m,u=px(x+.5)-camX,v=px(y+.5)-camY;
 c.save();
 // Two offset reflected warm panes inside same matte glass, not a glowing arrow.
 ink(c,'#6d5a5e',u-9,v-7,7,11);ink(c,'#9c8168',u-8,v-6,5,9);
 ink(c,DARK,u-6,v-6,1,9);ink(c,DARK,u-8,v-2,5,1);
 ink(c,'#e0b989',u-8,v-5,2,2);ink(c,'#cf9d77',u-5,v-1,2,2);
 ink(c,'#5c5666',u+4,v-3,6,10);ink(c,'#967267',u+5,v-2,4,8);
 ink(c,DARK,u+7,v-2,1,8);ink(c,DARK,u+5,v+1,4,1);
 ink(c,EMBER,u+5,v+2,2,2);
 // Narrow glass reflection follows pane diagonal; not a path or an entrance shape.
 seg(c,'#a1a2a1',u-12,v+5,u+2,v-8);
 c.restore();
}
function glassWindow(c:C,r:RoomDef,[x,f]:Socket){
 if(!dry(r,x-2,x+2,f,5))return;
 const u=px(x+.5),v=px(f),a=u-31,b=u+31,t=v-65,z=v-13;
 // Shared workshop view: dark actual urban skyline through glazed arch.
 c.save();c.beginPath();c.moveTo(a,z);c.lineTo(a,t+13);c.lineTo(a+10,t+3);c.lineTo(u-8,t);c.lineTo(u+8,t);c.lineTo(b-10,t+3);c.lineTo(b,t+13);c.lineTo(b,z);c.closePath();c.clip();
 ink(c,'#273247',a,t,b-a+1,z-t);
 for(let i=0;i<=62;i++){const k=t+18+Math.round(4*Math.sin(i*.09)+5*Math.sin(i*.17));ink(c,'#4b4355',a+i,k,1,z-k);}
 for(const [dx,w,h] of [[-23,13,19],[-7,16,28],[10,14,23],[27,18,16]] as const){
   const p=u+dx-Math.floor(w/2),y=z-h;ink(c,'#33313d',p,y,w,h);ink(c,TRIM,p+1,y,w-2,1);
   for(let yy=y+5;yy<z-3;yy+=6)for(let xx=p+3;xx<p+w-2;xx+=5)ink(c,hash2(xx,yy,242)>.82?'#ad866c':'#41535f',xx,yy,2,3);
 }
 c.restore();
 for(const p of [a,b-3]){ink(c,DARK,p,t+13,4,z-t-13);ink(c,COPPER,p+1,t+14,1,z-t-15);}
 seg(c,DARK,a+1,t+13,a+10,t+3,3);seg(c,DARK,a+10,t+3,u-8,t,3);seg(c,DARK,u-8,t,u+8,t,3);seg(c,DARK,u+8,t,b-10,t+3,3);seg(c,DARK,b-10,t+3,b-1,t+13,3);
 ink(c,DARK,u-1,t+3,2,z-t-3);ink(c,TRIM,a+3,t+34,b-a-6,2);ink(c,COPPER,a+4,z,b-a-7,2);
}
function rack(c:C,r:RoomDef,[x,f]:Socket){
 if(!dry(r,x-2,x+2,f,4))return;
 const u=px(x+.5),v=px(f),a=u-23,b=u+23;
 // Grounded leaning A-frame for glazing offcuts, unmistakably vertical and rear.
 for(const d of [-1,1]){
   seg(c,DARK,u+d*22,v-2,u+d*13,v-52,5);seg(c,TRIM,u+d*22,v-2,u+d*13,v-52,2);
   ink(c,DARK,u+d*22-5,v-3,11,3);ink(c,COPPER,u+d*22-4,v-3,9);
 }
 seg(c,DARK,a+5,v-12,b-5,v-12,5);seg(c,TRIM,a+5,v-12,b-5,v-12,2);
 for(const [dx,h,w] of [[-13,35,11],[-2,42,12],[10,31,9]] as const){
   const x0=u+dx,y=v-14-h;
   // Pale single-pixel diagonals reflect glass thickness; no opaque rectangle of person size.
   ink(c,DARK,x0,y,w,h);ink(c,GLASS,x0+1,y+1,w-2,h-2);
   seg(c,PALE,x0+2,y+4,x0+w-3,y+15);seg(c,'#758d91',x0+2,y+6,x0+w-2,y+18);
   ink(c,'#62767e',x0+1,y+1,1,h-3);
 }
 ink(c,COPPER,u-14,v-12,28,1);
}
function bench(c:C,r:RoomDef,[x,f]:Socket){
 if(!dry(r,x-2,x+2,f,3))return;
 const u=px(x+.5),v=px(f);
 for(const d of [-1,1]){ink(c,DARK,u+d*24-3,v-20,6,20);ink(c,TRIM,u+d*24-2,v-19,2,17);}
 ink(c,DARK,u-30,v-26,61,7);ink(c,TRIM,u-29,v-25,59,5);ink(c,COPPER,u-28,v-25,57);
 // Glazier cutter, ruler and angled offcut with believable highlights.
 seg(c,DARK,u-17,v-30,u+8,v-28,3);seg(c,COPPER,u-17,v-30,u+8,v-28);
 ink(c,'#587681',u+11,v-35,15,9);seg(c,PALE,u+13,v-33,u+22,v-27);
 ink(c,EMBER,u-10,v-34,6,3);ink(c,DARK,u-5,v-34,2,3);
}
export function neonCacheArchitecture(room:RoomDef,layout:NeonCacheArtLayout,active:boolean,base?:Paint):Paint|undefined{
 if(!active||(!isRoad(room)&&!isCache(room)))return base;
 return(c,l)=>{if(isRoad(room)){base?.(c,l);c.save();roadSign(c,room,layout.roadSign);highSlat(c,room,layout.roadTread);c.restore();return;}
 c.save();glassWindow(c,room,layout.window);for(const m of layout.racks)rack(c,room,m);bench(c,room,layout.bench);for(const s of layout.workshopTreads)tread(c,room,s);c.restore();};
}
export function neonCachePlateMounted(r:RoomDef,m=NEON_CACHE_ART.plate){return isCache(r)&&dry(r,m[0]-1,m[0]+1,m[1],3);}
export function drawNeonCachePlate(c:C,cx:number,floor:number,claimed:boolean){
 const d=(k:string,x:number,y:number,w:number,h=1)=>ink(c,k,cx+x,floor+y,w,h);
 // Spare plate cradle on two actual feet; worn replacement sign only before claim.
 for(const x of [-10,8]){d(DARK,x,-10,3,10);d(TRIM,x+1,-9,1,7);}
 d(DARK,-14,-15,29,6);d(TRIM,-13,-14,27,4);d(COPPER,-11,-14,23);
 if(claimed)return;
 for(let j=0;j<14;j++){const w=j===0||j===13?13:15;d(j<2?COPPER:DARK,-w,-17-j,w*2+1);if(j>1&&j<13)d(GLASS,-w+1,-17-j,w*2-1);}
 // Tiny typographic fragments, not new lore glyph or quest marker.
 d(PALE,-10,-26,8,2);d(ROSE,-10,-23,12,1);d(EMBER,2,-26,5,2);d(COPPER,9,-25,2,4);
 seg(c,PALE,cx-12,floor-19,cx+9,floor-29);
}
