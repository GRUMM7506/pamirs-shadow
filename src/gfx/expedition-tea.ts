import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {teaLinked} from '../story/expedition-tea-route';
import {isAuthoredHorn} from '../world/horn-route';
import {TEA_LAYOUT as T,isAuthoredTea} from '../world/tea-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#463c36', WOOD='#756048', EDGE='#a18b66', HEAP='#575147', STONE='#827a65';
const RUST='#98654d', WEFT='#b79a70', TEAL='#596b66', CLOTH='#79534a';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function floor(r:RoomDef,l:number,h:number,f:number,head=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function roof(r:RoomDef,l:number,h:number,y:number):boolean{
  for(let x=l;x<=h;x++)if(at(r,x,y)!=='#')return false;
  return true;
}
function post(c:CanvasRenderingContext2D,x:number,a:number,b:number):void{
  ink(c,DARK,x-4,a,9,b-a);
  ink(c,WOOD,x-3,a+2,7,b-a-5);
  ink(c,EDGE,x-2,a+4,1,b-a-9);
  for(let y=a+13;y<b-9;y+=19)ink(c,DARK,x-3,y,7,2);
  ink(c,HEAP,x-6,b-5,13,5);ink(c,STONE,x-5,b-4,11,2);
}
function diamond(c:CanvasRenderingContext2D,x:number,y:number,s:number,color:string):void{
  stroke(c,color,x-s,y,x,y-s);stroke(c,color,x,y-s,x+s,y);
  stroke(c,color,x+s,y,x,y+s);stroke(c,color,x,y+s,x-s,y);
}
/** A low woven rear shade, fastened into two actual stone-backed posts. */
function shade(c:CanvasRenderingContext2D,r:RoomDef):void{
  const l=11,h=23,f=11;
  if(!floor(r,l,h,f,6)||!roof(r,l,h,4))return;
  const a=px(l+.5),b=px(h+.5),top=px(5),v=px(f);
  post(c,a,top,v);post(c,b,top,v);
  ink(c,DARK,a-8,top+9,b-a+17,7);ink(c,WOOD,a-7,top+10,b-a+15,4);
  for(let x=a;x<b;x+=2){
    const k=(x-a)/(b-a),sag=Math.round(5*Math.sin(k*Math.PI)),stripe=Math.floor((x-a)/15)%3;
    const y=top+16+sag;
    ink(c,stripe===0?TEAL:stripe===1?CLOTH:RUST,x,y,2,10);
    ink(c,WEFT,x,y+1,2);ink(c,DARK,x,y+10,2,2);
    if(hash2(x,172,11)>.58)ink(c,EDGE,x,y+5,1,3);
  }
  for(let x=a+3;x<b;x+=6)ink(c,WEFT,x,top+30,1,3);
  for(const [x,d] of [[a,1],[b,-1]] as const){
    stroke(c,DARK,x,top+39,x+d*24,top+15,4);
    stroke(c,WOOD,x,top+38,x+d*24,top+15,2);
    ink(c,EDGE,x-3,top+38,7,2);
  }
}
/** Rear wind-screen with an open center rather than a fake traversable door. */
function sillScreen(c:CanvasRenderingContext2D,r:RoomDef):void{
  const l=30,h=38,f=11;
  if(!floor(r,l,h,f,4))return;
  const a=px(l+.5),b=px(h+.5),v=px(f),y=v-50;
  post(c,a,y,v);post(c,b,y,v);
  ink(c,DARK,a-5,y-3,b-a+11,6);ink(c,WOOD,a-4,y-2,b-a+9,3);
  // A fixed low rear crossbar reads as a wind screen, not a doorway.
  ink(c,DARK,a,v-18,b-a,4);ink(c,WOOD,a+1,v-18,b-a-1,2);
  for(let x=a+22;x<b-18;x+=17){ink(c,TEAL,x,v-21,2,7);ink(c,EDGE,x,v-21,1,4);}
  for(const [x,d] of [[a,1],[b,-1]] as const){
    for(let i=0;i<18;i++){
      const u=x+d*i,s=y+4+Math.floor(i/5);
      ink(c,i%4===0?EDGE:TEAL,u,s,1,27-Math.floor(i/3));
      if(i%3===0)ink(c,WEFT,u,s+21,1,2);
    }
    stroke(c,DARK,x,y+30,x+d*17,y+8,2);
  }
}
function cradle(c:CanvasRenderingContext2D,r:RoomDef,tx:number,sill=false):void{
  if(!floor(r,tx-1,tx+1,11,2))return;
  const u=px(tx+.5),v=px(11);
  const a=sill?19:20;
  ink(c,HEAP,u-a,v-4,a*2+1,4);
  ink(c,STONE,u-a+2,v-7,a*2-3,4);
  ink(c,DARK,u-a,v-9,a*2+1,3);
  ink(c,EDGE,u-a+2,v-9,a*2-3);
  for(let i=-a+4;i<a-2;i+=7)ink(c,WOOD,u+i,v-7,2,5);
}
/** Three embroidered bands belong to the wall, not a collectible or receipt. */
function elderNook(c:CanvasRenderingContext2D,r:RoomDef):void{
  const l=42,h=50,f=11,v=px(f),u=px(T.elder[0]+.5);
  if(floor(r,l,h,f,5)&&roof(r,l,h,4)){
    const a=px(l+.5),b=px(h+.5),y=px(5)+7;
    for(const x of [a+6,b-6]){
      ink(c,DARK,x-1,px(5),3,y-px(5)+2);ink(c,WOOD,x,px(5),1,y-px(5)+2);
      ink(c,EDGE,x-2,px(5),5,2);
    }
    ink(c,DARK,a,y,b-a,5);ink(c,WOOD,a+1,y+1,b-a-2,3);
    for(let i=0;i<3;i++){
      const x=u-34+i*34,w=18,len=[37,44,39][i]!;
      ink(c,DARK,x-w/2-1,y+5,w+2,len+1);
      ink(c,[CLOTH,TEAL,RUST][i]!,x-w/2,y+5,w,len);
      ink(c,WEFT,x-w/2+2,y+7,1,len-6);
      ink(c,WEFT,x+w/2-3,y+7,1,len-6);
      for(let dy=14;dy<len-4;dy+=11)diamond(c,x,y+dy,4,WEFT);
      for(let k=-7;k<8;k+=3)ink(c,EDGE,x+k,y+len+5,1,3);
      stroke(c,WOOD,x-5,y,x-5,y+7);stroke(c,WOOD,x+5,y,x+5,y+7);
    }
  }
  if(floor(r,44,48,f,2)){
    ink(c,DARK,u-30,v-3,61,3);
    ink(c,CLOTH,u-28,v-4,57,3);
    ink(c,WEFT,u-25,v-3,51);
    for(let x=u-25;x<u+27;x+=6)ink(c,TEAL,x,v-4,2,2);
    ink(c,TEAL,u+15,v-6,13,4);
    ink(c,WEFT,u+17,v-6,8);
  }
}
function knee(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')continue;
    const u=px(x+(d>0?1:0)),v=px(f)+4;
    stroke(c,DARK,u+d*2,v+12,u-d*13,v,3);
    stroke(c,WOOD,u+d*2,v+11,u-d*13,v);
    ink(c,EDGE,u-d*13,v,3,2);
  }
}
/** The low Horn board sits out in the chamber. Its rear trestle
 * bears on real stone, not on an invented neighbouring platform. */
function hornTrestle(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h]=T.horn,f=9,base=11;
  if(!floor(r,l,h,base)||Array.from({length:h-l+1},(_,i)=>at(r,l+i,f)).some(tile=>tile!=='='))return;
  const a=px(l+.5),b=px(h+.5),y=px(f)+6,v=px(base);
  for(const [x,d] of [[a,1],[b,-1]] as const){
    post(c,x,y,v);
    stroke(c,DARK,x,y+15,x+d*16,y,3);
    stroke(c,WOOD,x,y+15,x+d*16,y,1);
    ink(c,EDGE,x-4,y,9,2);
  }
}
function worn(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let i=l;i<=h;i++)if(floor(r,i,i,f)&&hash2(i,f,172)>.68){
    const x=px(i),y=px(f);ink(c,HEAP,x+2,y-2,12,2);ink(c,STONE,x+3,y-2,9);
  }
}
/** Only the exact linked expedition pair receives these rear architectural marks.
 * No progress state, checkpoint furniture, person, steam or bowl is baked. */
export function teaArchitecture(room:RoomDef,horn:RoomDef|undefined,tea:RoomDef|undefined,base?:Painter):Painter|undefined{
  const native=isAuthoredTea(room),source=isAuthoredHorn(room);
  if(!native&&!source||!teaLinked(source?room:horn,native?room:tea))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();
    if(native){
      shade(c,room);sillScreen(c,room);elderNook(c,room);
      cradle(c,room,T.kettle[0]);cradle(c,room,T.sill[0],true);
      for(const f of [28,25,22,19,16,13,11])knee(c,room,24,27,f);
      knee(c,room,13,16,31);
      worn(c,room,8,52,11);worn(c,room,17,23,31);
    }else{
      for(const f of [3,6,9])knee(c,room,43,46,f);
      hornTrestle(c,room);
    }
    c.restore();
  };
}
