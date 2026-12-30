import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimRiverRoad,RIM_RIVER_ROAD_LAYOUT as L} from '../world/river-rim-road-route';
import {isAuthoredTugaiMoor} from '../world/moor-route';
import {riverRoadLinked} from '../story/expedition-river-road-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const SHADE='#34493b',BARK='#675941',WOOD='#897450',EDGE='#b29b6d',ROPE='#ad9568',PALE='#d4c39e',OLIVE='#586b4b',REED='#899268',WET='#4b6f5e',ALGAE='#78947a',WATER='#609a92',GLINT='#a5c6b5',SEDIMENT='#9d9975';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
 for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;
}
function lash(c:C,x:number,y:number):void{ink(c,SHADE,x-5,y-2,11,5);ink(c,ROPE,x-4,y-1,9,3);stroke(c,PALE,x-3,y-1,x+3,y+1);stroke(c,BARK,x+3,y-1,x-3,y+1);}
function post(c:C,x:number,y:number,v:number):void{
 if(v-y<6)return;ink(c,SHADE,x-4,y,9,v-y);ink(c,BARK,x-3,y+1,7,v-y-2);ink(c,WOOD,x-2,y+2,2,v-y-4);ink(c,EDGE,x-2,y+3,1,v-y-5);
 for(let k=y+12;k<v-7;k+=19)lash(c,x,k);
 ink(c,SHADE,x-6,v-4,13,4);ink(c,BARK,x-5,v-3,11,3);ink(c,EDGE,x-4,v-3,9);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 const v=p(f);
 for(const [tx,d] of [[a,-1],[b,1]] as const){
  const x=p(tx+.5);
  if(at(r,tx+d,f)==='#'){const u=p(tx+(d===1?1:0));stroke(c,SHADE,u,v+13,x,v+3,4);stroke(c,WOOD,u,v+13,x,v+3,2);lash(c,x,v+3);}
  else{
   let y=f-1;while(y>=f-4&&at(r,tx,y)==='.')y--;
   if(y>=f-4&&['#','='].includes(at(r,tx,y)??'')){stroke(c,SHADE,x,p(y)+4,x,v+4,3);stroke(c,ROPE,x,p(y)+4,x,v+4);lash(c,x,v+4);}
  }
 }
}
function moorCollar(c:C,r:RoomDef):void{for(const f of L.moorTreads)tread(c,r,L.moor[0],L.moor[1],f);}
/** Pixel spans clipped to genuine air/water. The old branch ends in
 * stone and does not invent underwater collision or cover air. */
function openRect(c:C,r:RoomDef,color:string,x:number,y:number,w:number,h:number,wetOnly=false):void{
 const a=Math.round(x),b=Math.round(y),endX=a+w,endY=b+h;
 for(let yy=b;yy<endY;yy++)for(let xx=a;xx<endX;){
  const tx=Math.floor(xx/TILE),tile=at(r,tx,Math.floor(yy/TILE)),next=Math.min(endX,p(tx+1));
  if(tile==='~'||(!wetOnly&&tile==='.'))ink(c,color,xx,yy,next-xx);xx=next;
 }
}
function openLine(c:C,r:RoomDef,color:string,x:number,y:number,u:number,v:number,w=1,wetOnly=false):void{
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
 for(let i=0;i<=n;i++)openRect(c,r,color,x+(u-x)*i/n,y+(v-y)*i/n,w,w,wetOnly);
}
function root(c:C,r:RoomDef,a:number,t:number,b:number,f:number,second:boolean):void{
 // Whole opposed actual root is solid masonry below the real canopy.
 // A malformed missing stone must not acquire an invented root fringe.
 if(!r.rows.slice(t,f+1).every(row=>row.slice(a,b+1)==='#'.repeat(b-a+1))||r.rows[t-1]?.slice(a,b+1)!=='#'.repeat(b-a+1))return;
 const top=p(t),bottom=p(f+1),left=p(a),right=p(b+1),center=Math.round((left+right)/2);
 // Organic exposed bark follows each real solid side, not a rectangle.
 for(const [x,d] of [[left,-1],[right,1]] as const){
  for(let y=top;y<bottom;y++){
   const k=(y-top)/Math.max(1,bottom-top),swell=3+Math.round(4*Math.sin(k*Math.PI))+(hash2(x,y,231)>.75?1:0);
   const u=d<0?x-swell:x;
   openRect(c,r,k>.63?WET:SHADE,u,y,swell,1);
   openRect(c,r,k>.63?ALGAE:BARK,u+(d<0?1:0),y,Math.max(1,swell-2),1);
   if(y%9<3)openRect(c,r,k>.63?WET:WOOD,u+(d<0?1:swell-3),y,1,1);
  }
  // Thin submerged tendrils, visibly attached at the actual root
  // underside; open wet path remains wide and unobstructed.
  const s=x-d*11,tip=x+d*(second?16:13);
  openLine(c,r,SHADE,s,bottom-3,tip,bottom+18,4,true);
  openLine(c,r,WET,s,bottom-2,tip,bottom+18,2,true);
  openLine(c,r,ALGAE,s+1,bottom-2,tip,bottom+15,1,true);
  openLine(c,r,WET,s+d*7,bottom+6,tip+d*8,bottom+9,2,true);
 }
 // Small short fork from the underside with soft algae, no solid block.
 openLine(c,r,SHADE,center-3,bottom-2,center+5,bottom+12,3,true);
 openLine(c,r,ALGAE,center-2,bottom-1,center+5,bottom+11,1,true);
}
/** Real air pocket below the first root and real far waterline.
 * Only actual air immediately above actual wet tiles; subtle reflection
 * strips, no halo, invented bubble source or arrows. */
function waterline(c:C,r:RoomDef,a:number,b:number,top:number,bottom:number):void{
 const f=bottom+1;
 if(!r.rows.slice(top,bottom+1).every(row=>row.slice(a,b+1)==='.'.repeat(b-a+1))||r.rows[f]?.slice(a,b+1)!=='~'.repeat(b-a+1))return;
 const v=p(f);
 for(let tx=a;tx<=b;tx++){
  const x=p(tx)+2;
  ink(c,WATER,x,v-2,11,1);ink(c,GLINT,x+2,v-1,5+Math.floor(hash2(tx,f,231)*5));
  if(tx%3===0)ink(c,PALE,x+4,v-3,3);
 }
}
function sediment(c:C,r:RoomDef):void{
 const [a,t,b,f]=L.water;
 // Worn sandy ford impressions along the ACTUAL submerged bed,
 // tiny paired marks (not arrow heads or glowing pickups).
 for(let tx=a;tx<=b;tx++){
  if(at(r,tx,f)!=='~'||at(r,tx,f+1)!=='#'||!r.rows.slice(t+2,f+1).every(row=>row[tx]==='~'))continue;
  const u=p(tx)+2,v=p(f+1);
  if(hash2(tx,f,231)>.36){ink(c,WET,u,v-3,12,2);ink(c,SEDIMENT,u+2,v-3,7);}
  if(tx%3===1){ink(c,SHADE,u+2,v-7,4,2);ink(c,ALGAE,u+3,v-7,2);ink(c,SHADE,u+7,v-4,3,2);}
 }
}
function reeds(c:C,r:RoomDef,tx:number,f:number):void{
 if(!dry(r,tx-1,tx+1,f,2))return;
 const x=p(tx+.5),v=p(f);
 for(let j=0;j<7;j++){
  const u=x-12+j*4,h=11+Math.floor(hash2(tx,j,231)*16);
  stroke(c,j%2?REED:OLIVE,x+j-3,v-2,u,v-h,2);if(j%3===0)ink(c,WOOD,u-1,v-h-2,3,4);
 }
 ink(c,SHADE,x-13,v-2,27,2);
}
function dryBank(c:C,r:RoomDef,a:number,b:number,f:number):void{
 for(let tx=a;tx<=b;tx++)if(dry(r,tx,tx,f)){
  const x=p(tx)+2,v=p(f);ink(c,SHADE,x,v-2,12,2);ink(c,WOOD,x+1,v-2,10);
  if(hash2(tx,f,231)>.72)ink(c,EDGE,x+3,v-2,5);
 }
}
function readPlaque(c:C,r:RoomDef):void{
 const [tx,ty]=L.read,f=ty+1;if(!dry(r,tx,tx,f,3))return;
 const x=p(tx+.5),v=p(f),y=v-37;
 post(c,x,y+18,v);ink(c,SHADE,x-15,y,31,25);ink(c,BARK,x-14,y+1,29,23);
 ink(c,WOOD,x-12,y+3,25,19);ink(c,EDGE,x-12,y+3,25);lash(c,x,y+21);
}
/** Upper canopy is a dry rest/veranda over real solid footing, with
 * two timber-supported posts and naturally tapered reed leaves. */
function canopy(c:C,r:RoomDef):void{
 const a=21,b=33,f=L.upper[2];if(!dry(r,a,b,f,5))return;
 const x=p(a+.5),u=p(b+.5),v=p(f),y=v-67;
 // A layered light timber reed canopy, visibly resting on posts.
 for(const q of [x,u])post(c,q,y+8,v);
 ink(c,SHADE,x-8,y+7,u-x+17,8);ink(c,BARK,x-7,y+8,u-x+15,6);ink(c,EDGE,x-6,y+8,u-x+13,1);
 for(let j=x-6;j<=u+5;j++){
  const top=y-4+Math.floor(4*Math.abs(j-(x+u)/2)/Math.max(1,(u-x)/2));
  ink(c,OLIVE,j,top,1,9);if(j%5<2)ink(c,REED,j,top+1,1,7);
 }
 for(const [q,d] of [[x,1],[u,-1]] as const){stroke(c,SHADE,q,y+35,q+d*23,y+12,4);stroke(c,WOOD,q,y+35,q+d*23,y+12,2);lash(c,q,y+16);}
}
function local(c:C,r:RoomDef):void{
 for(const f of L.entryTreads)tread(c,r,L.bottom[0],L.bottom[1],f);
 for(const f of L.serviceTreads)tread(c,r,L.service[0],L.service[1],f);
 for(const f of L.ladderTreads)tread(c,r,L.ladder[0],L.ladder[1],f);
 root(c,r,L.firstRoot[0],L.firstRoot[1],L.firstRoot[2],L.firstRoot[3],false);
 root(c,r,L.secondRoot[0],L.secondRoot[1],L.secondRoot[2],L.secondRoot[3],true);
 for(const s of [L.pocket,L.surface])waterline(c,r,s[0],s[2],s[1],s[3]);
 sediment(c,r);readPlaque(c,r);canopy(c,r);
 for(const s of [L.entry,L.launch,L.bank,L.ledge,L.upper])dryBank(c,r,s[0],s[1],s[2]);
 reeds(c,r,18,L.launch[2]);reeds(c,r,55,L.bank[2]);reeds(c,r,41,L.upper[2]);
}
export function rimRiverRoadArchitecture(room:RoomDef,road:RoomDef|undefined,moor:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimRiverRoad(room),old=isAuthoredTugaiMoor(room);
 if((!here&&!old)||!riverRoadLinked(here?room:road,old?room:moor))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else moorCollar(c,room);c.restore();};
}
