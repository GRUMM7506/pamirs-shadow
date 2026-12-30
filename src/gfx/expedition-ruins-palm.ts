import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {RUINS_PALM_LAYOUT as L,isAuthoredRuinsPalm} from '../world/palm-route';
import {palmLinked} from '../story/expedition-palm-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#392d2c', WOOD='#68473d', WARM='#a57a52',
  PALE='#d2b185', METAL='#695c53', EDGE='#a18a72', ALGAE='#8b6d55', RUST='#9b644c';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=2):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function rivet(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,WARM,x-1,y-1,3,2);ink(c,PALE,x,y-1,1);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,METAL,u-6,v-3,13,3);ink(c,EDGE,u-5,v-3,11);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)&&(all||hash2(x,f,186)>.61)){
    const a=px(x),v=px(f);ink(c,DARK,a+2,v-2,12,2);ink(c,ALGAE,a+3,v-2,10);
  }
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+1,7,v-y-4);
  ink(c,WARM,u-2,y+3,1,v-y-6);
  foot(c,u,v);
}
/** Native Rock treads sit against true stone, their brackets remain
 * within the new vertical collar. No old waterline details change. */
function anchoredTread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=px(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x+d,f)!=='#')continue;
    const u=px(x+(d===1?1:0)),b=v+(at(r,x+d,f+1)==='#'?24:13);
    ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);
    stroke(c,DARK,u+d,b,u-d*18,v+5,4);stroke(c,METAL,u+d,b,u-d*18,v+5,2);
    stroke(c,EDGE,u,b-1,u-d*18,v+5);rivet(c,u-d*4,v+7);
  }
}
/** Dry ochre plaster is a physical rear restoration surface,
 * with chipped margins and short stroke marks, not a fake
 * numbered fresco or a secret diagram. */
function restorationStand(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [tx,ty]=L.read,f=ty+1;if(!ground(r,tx-2,tx+2,f,4))return;
  const x=px(tx+.5),v=px(f),y=v-49;
  for(const d of [-1,1])post(c,x+d*20,y,v);
  ink(c,DARK,x-25,y-3,51,7);ink(c,WOOD,x-24,y-2,49,5);ink(c,WARM,x-23,y-2,47);
  for(let j=0;j<40;j++){
    const w=18-Math.floor(Math.max(0,Math.abs(j-19)-14)/2);
    ink(c,DARK,x-w,y+5+j,w*2+1);ink(c,j%9===0?'#ad8465':'#98785d',x-w+1,y+5+j,w*2-1);
    if(j%7===0)ink(c,'#b08b69',x-w+3,y+5+j,Math.max(1,w*2-6));
  }
  for(const d of [-1,1]){stroke(c,DARK,x+d*20,v-7,x+d*10,v-17,3);stroke(c,WARM,x+d*20,v-7,x+d*10,v-17);rivet(c,x+d*20,v-7);}
  // Actual small pigment jars on the grounded foot, no hint or
  // decorative floating collectible. They remain separate from
  // the native earned paper sketch.
  for(const [d,h] of [[-24,11],[25,8]] as const){
    const u=x+d;for(let j=0;j<h;j++){
      const w=Math.min(5,j+2,h-j+2);ink(c,DARK,u-w,v-h+j,2*w+1);ink(c,RUST,u-w+1,v-h+j,2*w-1);
    }
    ink(c,PALE,u-2,v-h-1,5,2);
  }
}
/** Fixed anchored lamp and visible physical direct beam. The
 * fan stops at the real floor patch; every painted strip is
 * inside actual dry air and never passes through the baffle.
 * No global light or weather dependency. */
function fixedLamp(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [tx,ty]=L.lamp,[a,b]=L.beam,f=L.deck[2];
  if(at(r,tx,2)!=='#'||!ground(r,a,b,f,4))return;
  for(let y=3;y<=ty;y++)if(at(r,tx,y)!=='.')return;
  const u=px(tx+.5),y=px(ty+.5),floor=px(f),left=px(a),right=px(b+1)-1,top=px(3);
  // Subdued local direct cone as warm rear plaster wash. No
  // self-illuminated arrows, and no cue west of actual baffle.
  for(let v=y+6;v<floor;v++){
    const q=(v-y)/(floor-y),l=Math.round(u+(left-u)*q),h=Math.round(u+(right-u)*q);
    for(let x=l;x<=h;){
      if(at(r,Math.floor(x/TILE),Math.floor(v/TILE))!=='.'){x++;continue;}
      const start=x;while(x<=h&&at(r,Math.floor(x/TILE),Math.floor(v/TILE))==='.')x++;
      ink(c,v%7===0?'#65503f':'#594638',start,v,x-start);
    }
  }
  ink(c,'#a27e56',left,floor-4,right-left+1,3);ink(c,'#c6a475',left+1,floor-4,right-left-1,1);
  for(let x=left+5;x<right;x+=8)ink(c,'#d1b182',x,floor-3,3);
  // Physical brass lamp held by two thin chains from roof.
  ink(c,DARK,u-9,top,19,5);ink(c,METAL,u-8,top+1,17,3);rivet(c,u-5,top+2);rivet(c,u+5,top+2);
  for(const d of [-1,1]){
    stroke(c,DARK,u+d*5,top+4,u+d*10,y-2,3);stroke(c,WARM,u+d*5,top+4,u+d*10,y-2);
  }
  for(let j=0;j<7;j++){
    const w=12-Math.floor(j/2);ink(c,DARK,u-w,y-2+j,2*w+1);ink(c,WARM,u-w+1,y-1+j,2*w-1);
  }
  ink(c,DARK,u-12,y-3,25,4);ink(c,PALE,u-11,y-2,23,2);
  ink(c,'#e1bc79',u-2,y-5,5,5);ink(c,'#f0d29b',u-1,y-4,3,3);
}
/** Only real hard baffle edges. Thin fired-clay lining is
 * mounted onto exposed face and underside, not a new shadow
 * wall or hidden crossable platform. */
function baffle(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,,b]=L.baffle;
  for(let y=t;y<=b;y++)if(at(r,x,y)==='#'&&at(r,x+1,y)==='.'){
    const u=px(x+1),v=px(y);ink(c,DARK,u,v+1,4,14);ink(c,RUST,u+1,v+2,2,12);ink(c,WARM,u+1,v+3,1,8);
    if(hash2(x,y,205)>.4)rivet(c,u+1,v+8);
  }
  if(at(r,x,b)==='#'&&at(r,x,b+1)==='.'){
    const u=px(x),v=px(b+1);ink(c,DARK,u+1,v-2,14,5);ink(c,METAL,u+2,v-1,12,3);ink(c,WARM,u+3,v,10);
  }
}
/** Actual hard receiving bed (x17..21) stops before the real
 * one-way descent at x13..16. A shallow terracotta bowl sits
 * on the real floor; its left edge meets the actor's exact
 * projected index notch, no cached correct shadow. */
function bowlScreen(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [tx,ty]=L.bowl,f=ty+1;if(!ground(r,17,21,f,2))return;
  const a=px(17),b=px(22),v=px(f),x=px(tx+.5);
  for(let j=0;j<17;j++){
    const inset=Math.max(0,3-Math.floor(j/3));ink(c,DARK,a+inset,v-17+j,b-a-2*inset);
    ink(c,j===1||j===2?'#be9a70':'#a4805d',a+inset+1,v-17+j,b-a-2*inset-2);
    if(j%5===0)for(let u=a+5;u<b-5;u+=9)ink(c,'#b48e65',u,v-17+j,2);
  }
  // Shallow oblique bowl; the lower left rim lies exactly on
  // the authored projection plane, with no fake doorway.
  for(let j=0;j<15;j++){
    const w=17-Math.floor(j*.45);ink(c,DARK,x-w,v-18+j,2*w+1);
    if(j>0&&j<14)ink(c,j<5?'#bd946b':'#ae805c',x-w+1,v-18+j,2*w-1);
    if(j===2||j===5||j===10)ink(c,'#c29a70',x-w+2,v-18+j,Math.max(1,2*w-3));
  }
  ink(c,DARK,x-18,v-18,37,4);ink(c,PALE,x-17,v-17,35,2);ink(c,'#725245',x-12,v-16,25,1);
  ink(c,DARK,x-10,v-4,21,4);ink(c,WOOD,x-9,v-3,19,3);
}
function shaft(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [a,b]=L.shaft.span,bed=28;
  for(const tx of [a,b]){
    if(at(r,tx,bed)!=='#'||at(r,tx,11)!=='=')continue;
    let clear=true;for(let y=12;y<bed;y++)if(!['.','='].includes(at(r,tx,y)??''))clear=false;
    if(!clear)continue;
    const u=px(tx+.5),top=px(11)+4,v=px(bed);post(c,u,top,v);
    for(const f of L.shaft.treads)if(at(r,tx,f)==='='){ink(c,DARK,u-6,px(f)+3,13,5);ink(c,METAL,u-5,px(f)+4,11,3);rivet(c,u,px(f)+5);}
  }
  for(const f of L.shaft.treads)anchoredTread(c,r,a,b,f);
  for(const [l,h,f] of L.exitSteps)anchoredTread(c,r,l,h,f);
}
/** A little actual restoration storage jar on the lower dry
 * rest, separate from the optical proof and no new interaction. */
function storageRest(c:CanvasRenderingContext2D,r:RoomDef):void{
  if(!ground(r,32,35,28,2))return;
  const x=px(33.5),v=px(28);
  for(let j=0;j<22;j++){
    const w=Math.min(9,j+3,24-j);ink(c,DARK,x-w,v-22+j,2*w+1);ink(c,RUST,x-w+1,v-22+j,2*w-1);
    if(j===4||j===13||j===18)ink(c,WARM,x-w+2,v-22+j,2*w-3);
  }
  ink(c,WOOD,x-5,v-24,11,4);ink(c,PALE,x-4,v-23,9);
  stroke(c,DARK,x+12,v-3,x+17,v-19,4);stroke(c,WARM,x+13,v-4,x+17,v-19,2);
}
function entryTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=L.east;if(at(r,x,t-1)!=='#'||!ground(r,x-1,x,b+1,1))return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.'||at(r,x-1,y)!=='.')return;
  const u=px(x+1),v=px(t);ink(c,DARK,u-32,v-2,32,5);ink(c,WOOD,u-31,v-1,30,3);ink(c,WARM,u-30,v-1,28);rivet(c,u-8,v);
  wear(c,r,x-1,x,b+1,true);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  shaft(c,r);storageRest(c,r);entryTrim(c,r);restorationStand(c,r);bowlScreen(c,r);fixedLamp(c,r);baffle(c,r);
  wear(c,r,6,12,11);wear(c,r,22,25,11);wear(c,r,44,53,11);wear(c,r,44,58,28);
}
function oldShrine(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=L.shrine;if(at(r,x,t-1)!=='#'||!ground(r,x,x+1,b+1,1))return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.'||at(r,x+1,y)!=='.')return;
  const a=px(x),v=px(t),f=px(b+1);
  ink(c,DARK,a,v-2,32,6);ink(c,WOOD,a+1,v-1,30,4);ink(c,WARM,a+2,v-1,28);
  wear(c,r,x,x+1,b+1,true);rivet(c,a+7,v);rivet(c,a+23,v);
  // A very small weathered ochre thumb impression on the real
  // jamb, not the six-finger sketch or a secret room preview.
  ink(c,RUST,a+5,f-5,3,2);ink(c,'#ac825e',a+8,f-4,2,1);
}
function oldHall(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of L.hallSteps)anchoredTread(c,r,a,b,f);
  // Actual upper new treads hang from real roof lip, with no
  // post extending down into the old native x76/f11 mural.
  for(const tx of [73,75])if(at(r,tx,3)==='='&&at(r,tx,6)==='='&&at(r,tx,8)==='='){
    let clear=true;for(const y of [4,5,7])if(at(r,tx,y)!=='.')clear=false;
    if(!clear)continue;
    const u=px(tx+.5);stroke(c,DARK,u,px(3)+4,u,px(8)+4,3);stroke(c,WARM,u+1,px(3)+4,u+1,px(8)+4);
    for(const f of [3,6,8])rivet(c,u,px(f)+4);
  }
}
/** Exact authored secret reciprocal links, old native painters
 * remain exact prefixes. No adjacent secret preview or numbered
 * mural cached; actual local proof belongs to runtime. */
export function ruinsPalmArchitecture(room:RoomDef,palm:RoomDef|undefined,shrine:RoomDef|undefined,hall:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredRuinsPalm(room),sourceS=room.id==='r_shrine',sourceH=room.id==='r_frescoes';
  const linkedS=palmLinked(local?room:palm,sourceS?room:shrine,'shrine'),linkedH=palmLinked(local?room:palm,sourceH?room:hall,'hall');
  if(local?!linkedS&&!linkedH:sourceS?!linkedS:sourceH?!linkedH:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(sourceS)oldShrine(c,room);else oldHall(c,room);c.restore();
  };
}
