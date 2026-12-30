import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {chalkLinked} from '../story/expedition-chalk-route';
import {CHALK_LAYOUT as C,isAuthoredChalk} from '../world/chalk-route';
import {isAuthoredFrame} from '../world/frame-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#302831', WOOD='#51454e', EDGE='#79666f', STONE='#69616c';
const PALE='#ac9998', RUST='#90656a', CLOTH='#543f49', COPPER='#98796c';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,x:number,f:number):void{
  ink(c,DARK,x-7,f-5,15,5);ink(c,STONE,x-6,f-4,13,3);
  ink(c,EDGE,x-4,f-4,9);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+2,7,v-y-6);
  ink(c,EDGE,u-2,y+3,1,v-y-8);
  for(let h=y+13;h<v-8;h+=15){
    ink(c,DARK,u-3,h,7,2);
    ink(c,COPPER,u-2,h+1,2,1);
  }
  foot(c,u,v);
}
/** Grounded stage-scaffold supporting visibly torn felt, part of the
 * real upper gallery, not a false door or a reflected corridor. */
function curtain(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(!ground(r,l,h,f,4))return;
  const a=px(l+.5),b=px(h+.5),v=px(f),y=v-53;
  post(c,a,y,v);post(c,b,y,v);
  ink(c,DARK,a-7,y-3,b-a+15,9);ink(c,WOOD,a-5,y-2,b-a+11,5);
  ink(c,EDGE,a-4,y-2,b-a+9,1);
  for(const [x,d] of [[a,1],[b,-1]] as const){
    stroke(c,DARK,x,y+25,x+d*19,y+3,4);
    stroke(c,EDGE,x,y+24,x+d*19,y+3,1);
  }
  const lo=a+7,hi=b-8,len=hi-lo;
  for(let u=lo;u<hi;u++){
    const n=u-lo,fold=Math.sin(n*.33),rag=Math.floor(hash2(u,176,9)*5);
    const depth=28+Math.floor(Math.sin(n*.079)*8)+rag-Math.floor(n*.17);
    if(depth<=3)continue;
    ink(c,fold>.5?RUST:fold>-.5?CLOTH:'#44343f',u,y+7,1,depth);
    if(fold>.77)ink(c,'#74505b',u,y+7,1,Math.max(4,depth-5));
    if(rag>3)ink(c,EDGE,u,y+7+depth,1,2);
  }
  for(let x=lo;x<hi;x+=9){
    ink(c,WOOD,x,y+4,4,4);ink(c,COPPER,x+1,y+5,2,2);
  }
  // Slanting dry support board behind the drape, with no horizontal
  // fake platform extending into the passage.
  stroke(c,DARK,a+2,v-5,a+25,v-32,3);
  stroke(c,WOOD,a+2,v-5,a+25,v-32,2);
  if(len>50){ink(c,PALE,b-12,y+2,4);ink(c,EDGE,b-6,y+9,2,3);}
}
/** Two equally weathered candidate surfaces. Static art deliberately
 * encodes no answer, and never paints a footprint or an echo. */
function wear(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1]){
    const x0=u+d*11-5;
    ink(c,DARK,x0,v-3,11,3);
    ink(c,STONE,x0+1,v-3,9,2);
    ink(c,PALE,x0+2,v-4,7);
  }
  ink(c,EDGE,u-3,v-2,7,1);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f)||(!all&&hash2(x,f,176)<.73))continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,STONE,u+3,v-2,10);
    if(hash2(x,f,77)>.68)ink(c,EDGE,u+5,v-3,5);
  }
}
/** The slate at the bend is only a blank board for the dynamic contour.
 * No filled figure, visible clue or fake doorway appears by default. */
function blankSlate(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f),a=u-20,b=u+20,y=v-36;
  post(c,a+3,y+4,v);post(c,b-3,y+4,v);
  ink(c,DARK,a,y,41,27);
  ink(c,WOOD,a+2,y+2,37,23);
  ink(c,'#433b43',a+4,y+4,33,19);
  ink(c,EDGE,a+2,y+2,37,2);
  // Small dark corner fasteners; the entire center remains blank.
  for(const q of [a+3,b-4]){ink(c,COPPER,q,y+3,2,2);ink(c,EDGE,q,y+22,2,1);}
  ink(c,STONE,a+1,y+7,1,15);ink(c,EDGE,b-1,y+8,1,13);
  ink(c,RUST,a+5,y+24,7,1);ink(c,DARK,b-12,y+1,4,1);
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,d:number,f:number):boolean{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return false;
  const u=px(x+(d>0?1:0)),v=px(f),long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.';
  stroke(c,DARK,u+d*2,v+(long?28:16),u-d*16,v+10,4);
  stroke(c,EDGE,u,v+(long?27:15),u-d*16,v+10,2);
  if(long)ink(c,COPPER,u-d*5,v+24,3,2);
  return true;
}
function bed(r:RoomDef,x:number,f:number):number{
  for(let y=f+1;y<=f+4;y++){
    if(at(r,x,y)==='#')return y;
    if(at(r,x,y)!=='.')break;
  }
  return 0;
}
function backed(r:RoomDef,l:number,h:number,f:number,depth=0):boolean{
  if(depth>5||r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return false;
  if(at(r,l-1,f)==='#'||at(r,h+1,f)==='#')return true;
  for(const x of [l,h]){
    if(bed(r,x,f))return true;
    let roof=f-1;
    while(roof>0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof<=5&&(at(r,x,roof)==='#'||backed(r,l,h,roof,depth+1)))return true;
  }
  return false;
}
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(cheek(c,r,x,d,f))continue;
    const u=px(x+.5),v=px(f)+4,b=bed(r,x,f);
    if(b){post(c,u,v,px(b));continue;}
    let roof=f-1;
    while(roof>0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof>5||at(r,x,roof)!=='#'&&!backed(r,l,h,roof))continue;
    const y=px(roof)+5;
    if(v>y){ink(c,DARK,u-2,y,5,v-y);ink(c,EDGE,u,y,1,v-y);ink(c,COPPER,u-3,v-1,7,2);}
  }
}
function shaft(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,a:number,b:number):void{
  for(let f=a;f<=b;f++)tread(c,r,l,h,f);
}
/** Actual reciprocal Frame–Chalk only, both secret. No preview hook or
 * future exit decoration, live echoes and contour stay runtime-only. */
export function chalkArchitecture(room:RoomDef,frame:RoomDef|undefined,chalk:RoomDef|undefined,base?:Painter):Painter|undefined{
  const native=isAuthoredChalk(room),source=isAuthoredFrame(room);
  if((!native&&!source)||!chalkLinked(source?room:frame,native?room:chalk))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();
    if(native){
      curtain(c,room,7,14,11);curtain(c,room,32,39,13);
      gravel(c,room,1,22,11);gravel(c,room,23,47,13);gravel(c,room,48,70,11);
      shaft(c,room,64,67,11,29);
      // Keep both cue surfaces exactly equal despite unrelated floor wear.
      gravel(c,room,62,67,29);gravel(c,room,71,79,29);gravel(c,room,83,86,29);
      if(room.rows[29]?.slice(72,77)==='.....'){
        gravel(c,room,71,71,29,true);gravel(c,room,77,77,29,true);gravel(c,room,72,76,32,true);
      }
      wear(c,room,C.noisy[0],C.noisy[1]+1);wear(c,room,C.silent[0],C.silent[1]+1);
      blankSlate(c,room,C.contour[0],C.contour[1]+1);
    }else{
      gravel(c,room,85,88,28,true);
      if(ground(room,86,87,28,5)&&at(room,87,22)==='#')
        post(c,px(87.5),px(23),px(28));
    }
    c.restore();
  };
}
