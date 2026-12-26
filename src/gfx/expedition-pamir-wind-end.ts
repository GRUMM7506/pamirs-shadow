import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimWindEnd,RIM_WIND_END_LAYOUT as L} from '../world/wind-rim-end-route';
import {isAuthoredRimWindRoad} from '../world/wind-rim-road-route';
import {windEndLinked} from '../story/expedition-wind-end-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type C=CanvasRenderingContext2D;
type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#322f3b',IRON='#576875',STEEL='#9caeb8',SNOW='#dce9e9',WOOD='#65494a',EDGE='#ac8874',HEMP='#bca48d';
const STONE=['#625b60','#6f6665','#7d6f69','#857971'] as const;
const WINDOW='#e9ad72',WARM='#ffd99c',DEEP='#aa7852',CLOTH='#774e54',WEFT='#c6a37e';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
 for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;
}
function bolt(c:C,x:number,y:number):void{ink(c,DARK,x-3,y-2,7,5);ink(c,IRON,x-2,y-1,5,3);ink(c,STEEL,x-1,y-1,2);}
function post(c:C,x:number,a:number,b:number):void{
 if(b-a<6)return;ink(c,DARK,x-4,a,9,b-a);ink(c,WOOD,x-3,a+1,7,b-a-2);ink(c,EDGE,x-2,a+2,1,b-a-5);
 for(let y=a+9;y<b-6;y+=17){ink(c,DARK,x-3,y,7,2);ink(c,EDGE,x-2,y+2,2);}
 ink(c,DARK,x-6,b-5,13,5);ink(c,STONE[0],x-5,b-4,11,3);ink(c,STONE[3],x-4,b-4,9);
}
/** Grounded rear tea-house interior and snow-covered timber roof. The real
 * native Samovar remains the sole foreground tea furniture/interaction. */
function teaHouse(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(!dry(r,a,b,f,5))return;
 const l=p(a)+5,right=p(b+1)-5,v=p(f),w=right-l,cx=Math.round((l+right)/2),top=v-76;
 // Rough courses on two cold masonry shoulders, central shaded back wall.
 ink(c,DARK,l,top+7,w,v-top-7);
 ink(c,'#50454d',l+12,top+15,w-24,v-top-15);
 const side=23;
 for(const edge of [l,right-side])for(let row=0;row<Math.floor((v-top-12)/6);row++){
  const y=top+11+row*6,off=row%2?5:0;
  for(let x=edge-off;x<edge+side;x+=11){
   const u=Math.max(edge,x),z=Math.min(edge+side,x+10);if(z<=u)continue;
   const shade=STONE[Math.floor(hash2(u,row,226)*STONE.length)]!;
   ink(c,shade,u,y,z-u,5);ink(c,STONE[3],u+1,y,Math.max(1,z-u-2));
   if(hash2(u,row,227)>.61)ink(c,DARK,u+1,y+3,Math.max(1,z-u-4));
  }
 }
 // The long eave sits on posts rather than floating in space.
 for(let x=l;x<right;x++){
  const slope=Math.floor(Math.abs(x-cx)*.12),y=top-6+slope;
  ink(c,DARK,x,y,1,15);ink(c,WOOD,x,y+5,1,6);
  const uneven=hash2(x,226,4)>.62?1:0;
  ink(c,SNOW,x,y+uneven,1,4-uneven);if(x%7<3)ink(c,'#f0efdc',x,y+uneven,1);
 }
 ink(c,DARK,l-3,top+7,w+6,7);ink(c,WOOD,l-2,top+8,w+4,4);ink(c,EDGE,l,top+8,w);
 for(let x=l+7;x<right;x+=11)ink(c,DARK,x,top+12,5,3);
 for(const [x,d] of [[l+8,1],[right-8,-1]] as const){
  post(c,x,top+11,v);
  stroke(c,DARK,x,top+28,x+d*19,top+13,4);stroke(c,EDGE,x,top+27,x+d*19,top+13,1);
 }
 // Large opaque warm lattice pane: framed by fixed wood, not a door
 // or new traversal surface. Its sill stays above the tea table.
 const ww=Math.min(60,w-62),wl=cx-Math.floor(ww/2),wy=top+19,wh=27;
 ink(c,DARK,wl-4,wy-4,ww+8,wh+9);ink(c,WOOD,wl-3,wy-3,ww+6,wh+6);
 ink(c,EDGE,wl-2,wy-3,ww+4,2);ink(c,WINDOW,wl,wy,ww,wh);
 ink(c,WARM,wl+2,wy+2,ww-4,8);ink(c,DEEP,wl+2,wy+wh-5,ww-4,3);
 for(let x=wl+Math.round(ww/3);x<wl+ww-4;x+=Math.round(ww/3)){
  ink(c,DARK,x,wy-1,3,wh+2);ink(c,EDGE,x,wy+1,1,wh-2);
 }
 ink(c,DARK,wl,wy+11,ww,2);ink(c,EDGE,wl,wy+11,ww);
 // Window upper frost and wood sill; no artificial emitted light.
 for(let x=wl+2;x<wl+ww-2;x+=4)if(hash2(x,f,226)>.52)ink(c,'#fbe4b4',x,wy+1,2,2);
 ink(c,DARK,wl-5,wy+wh+2,ww+10,4);ink(c,EDGE,wl-4,wy+wh+2,ww+8);
 // Two narrow woven panels with embroidered lozenges, grounded below.
 for(const x of [l+28,right-40]){
  const y=top+19;ink(c,DARK,x-1,y-1,14,37);ink(c,CLOTH,x,y,12,34);
  ink(c,WEFT,x+1,y+2,1,29);ink(c,WEFT,x+10,y+2,1,29);
  for(let j=7;j<=28;j+=10){const xx=x+6,yy=y+j;
   stroke(c,WEFT,xx-3,yy,xx,yy-3);stroke(c,WEFT,xx,yy-3,xx+3,yy);stroke(c,WEFT,xx+3,yy,xx,yy+3);stroke(c,WEFT,xx,yy+3,xx-3,yy);
  }
  for(let j=0;j<12;j+=3)ink(c,WEFT,x+j,y+34,1,2);
 }
 // Weathered felt along actual hard floor, behind native tea table.
 ink(c,DARK,l+20,v-4,w-40,4);ink(c,CLOTH,l+22,v-4,w-44,3);
 for(let x=l+24;x<right-23;x+=7)ink(c,WEFT,x,v-3,2,1);
}
function ringMount(c:C,r:RoomDef,tx:number,ty:number,roof:number):void{
 if(r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length!==1||at(r,tx,roof)!=='#'||!r.rows.slice(roof+1,ty+1).every(s=>s[tx]==='.'))return;
 const x=p(tx+.5),top=p(roof+1),end=p(ty+.5)-4;
 ink(c,DARK,x-9,top-2,19,8);ink(c,IRON,x-8,top-1,17,6);ink(c,STEEL,x-7,top-1,15);bolt(c,x-6,top+3);bolt(c,x+6,top+3);
 stroke(c,DARK,x,top+5,x,end,4);
 for(let y=top+6;y<end-3;y+=6){ink(c,IRON,x-1,y,3,4);ink(c,STEEL,x-2,y+1,1,3);}
 ink(c,DARK,x-5,end-11,11,7);ink(c,CLOTH,x-4,end-10,9,5);
 for(let i=0;i<3;i++)ink(c,HEMP,x-4,end-10+i*2,9);
 ink(c,DARK,x-3,end-4,7,4);ink(c,STEEL,x-2,end-3,5,3);
}
function fixedTread(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 const v=p(f);
 for(const [tx,d] of [[a,-1],[b,1]] as const){
  const x=p(tx+.5);if(at(r,tx+d,f)==='#'){
   const u=p(tx+(d===1?1:0));stroke(c,DARK,u,v+15,x,v+4,4);stroke(c,WOOD,u,v+15,x,v+4,2);bolt(c,x,v+4);
  }else if(['#','='].includes(at(r,tx,f-3)??'')&&r.rows.slice(f-2,f).every(s=>s[tx]==='.')){
   stroke(c,DARK,x,p(f-3)+4,x,v+4,3);stroke(c,HEMP,x,p(f-3)+4,x,v+4);bolt(c,x,v+3);
  }
 }
}
/** Real grounded catch or staging ledge supports, never a new horizontal
 * platform beneath the hook. */
function brace(c:C,r:RoomDef,a:number,b:number,f:number,bed:number):void{
 if(!dry(r,a,b,f)||bed<=f+1)return;
 for(const [tx,d] of [[a,1],[b,-1]] as const){
  if(at(r,tx,bed)!=='#'||!r.rows.slice(f+1,bed).every(s=>s[tx]==='.'||s[tx]==='='))continue;
  const x=p(tx+.5),y=p(f+1),v=p(bed);post(c,x,y,v);
  stroke(c,DARK,x,Math.min(v-5,y+22),x+d*14,y+3,4);stroke(c,WOOD,x,Math.min(v-6,y+21),x+d*14,y+3,2);
 }
}
function reel(c:C,r:RoomDef):void{
 const [tx,ty]=L.lever,f=ty+1;if(!dry(r,tx,tx,f,3))return;
 const x=p(tx+.5),v=p(f),y=v-21;
 // The reel sits on actual hard stone next to the native Samovar.
 post(c,x,y+3,v);ink(c,DARK,x-7,y-4,15,9);ink(c,IRON,x-6,y-3,13,7);bolt(c,x,y);
 ink(c,DARK,x-6,v-14,13,4);ink(c,HEMP,x-5,v-14,11,2);
}
function snowVista(c:C,r:RoomDef):void{
 const [a,b,f]=L.upperVista;if(!dry(r,a,b,f,4))return;
 const l=p(a),w=p(b-a+1),v=p(f),ridges=[[0,3],[.11,18],[.24,48],[.35,22],[.48,70],[.59,43],[.69,61],[.82,28],[.9,41],[1,8]] as const;
 const peak=(k:number)=>{for(let i=1;i<ridges.length;i++)if(k<=ridges[i]![0]){const [a,h]=ridges[i-1]!,[b,j]=ridges[i]!;return Math.round(h+(j-h)*(k-a)/(b-a));}return 0;};
 function px(x:number,y:number,color:string):void{if(at(r,Math.floor(x/TILE),Math.floor(y/TILE))==='.')ink(c,color,x,y,1);}
 for(let j=0;j<w;j++){
  const h=peak(j/Math.max(w-1,1)),near=Math.round(11+11*Math.sin(j/w*Math.PI));
  for(let k=0;k<h;k++)px(l+j,v-h+k,k<Math.min(6,Math.floor(h/7))?'#dce9e9':'#566779');
  for(let k=0;k<near;k++)px(l+j,v-near+k,k<2?'#8195a2':'#46596c');
 }
}
function supply(c:C,r:RoomDef):void{
 const [a,,f]=L.service;
 // Only the rack's actual three-tile footprint must be clear. The
 // distant service shaft has authentic one-way rungs in the same alcove.
 if(!dry(r,a,a+2,f,3))return;
 const v=p(f),x=p(a+1.5);
 // Real dry lower storage: spare straps around a low mounted timber
 // cradle, no reward box or misleading ladder.
 post(c,x-10,v-31,v);post(c,x+11,v-31,v);
 ink(c,DARK,x-14,v-32,29,6);ink(c,WOOD,x-13,v-31,27,4);ink(c,EDGE,x-12,v-31,25);
 for(let k=0;k<3;k++){const u=x-8+k*8;
  ink(c,DARK,u-2,v-27,5,19);ink(c,CLOTH,u-1,v-26,3,16);ink(c,WEFT,u-1,v-24,3,1);
  ink(c,IRON,u-3,v-9,7,4);ink(c,DARK,u-1,v-8,3,2);
 }
}
function collar(c:C,r:RoomDef,face:readonly[number,number,number],d:1|-1):void{
 const [x,t,b]=face;if(!r.rows.slice(t,b+1).every(s=>s[x]==='.'&&s[x+d]==='.')||at(r,x,b+1)!=='#'||at(r,x+d,b+1)!=='#')return;
 const u=p(d===1?x:x-1),v=p(b+1);
 ink(c,DARK,u+1,v-3,30,3);ink(c,IRON,u+2,v-3,28,2);ink(c,HEMP,u+3,v-3,26);
 for(const n of [5,19,27])bolt(c,u+n,v-2);
}
function local(c:C,r:RoomDef):void{
 collar(c,r,L.west,1);
 for(const f of L.shaftTreads)fixedTread(c,r,L.shaft[0],L.shaft[1],f);
 for(const f of L.lookoutTreads)fixedTread(c,r,L.ladder[0],L.ladder[1],f);
 for(const f of L.serviceTreads)fixedTread(c,r,L.serviceShaft[0],L.serviceShaft[1],f);
 fixedTread(c,r,L.retry[0],L.retry[1],L.retry[2]);
 ringMount(c,r,L.ring[0],L.ring[1],L.ringRoof[1]);
 for(const s of [L.launch,L.ledge])brace(c,r,s[0],s[1],s[2],L.catch[2]);
 teaHouse(c,r,L.ledge[0],L.ledge[1],L.ledge[2]);reel(c,r);snowVista(c,r);supply(c,r);
}
/** Exact linked pair only. Old Road's existing backdrop, two rings and
 * distant vista remain the supplied base, with only a new real collar. */
export function rimWindEndArchitecture(room:RoomDef,end:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimWindEnd(room),old=isAuthoredRimWindRoad(room);
 if((!here&&!old)||!windEndLinked(here?room:end,old?room:road))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else collar(c,room,L.road,-1);c.restore();};
}
