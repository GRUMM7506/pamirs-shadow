import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {frameLinked} from '../story/expedition-frame-route';
import {FRAME_LAYOUT as F,isAuthoredFrame} from '../world/frame-route';
import {isAuthoredUnderHall} from '../world/under-hall-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const SHADE='#302831', SLATE='#51434c', EDGE='#78636a', DRY='#72646b';
const RUST='#986c64', CHALK='#ab9994', CLOTH='#593d46', COPPER='#9b7967';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function dry(r:RoomDef,l:number,h:number,f:number,n=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function heel(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,SHADE,x-7,y-4,15,4);ink(c,DRY,x-6,y-4,12,2);
}
function leg(c:CanvasRenderingContext2D,x:number,top:number,u:number,floor:number):void{
  stroke(c,SHADE,x,top,u,floor-3,7);
  stroke(c,SLATE,x+1,top+2,u+1,floor-4,4);
  stroke(c,EDGE,x+1,top+3,u+1,floor-5);
  heel(c,u,floor);
}
function frameRail(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number):void{
  ink(c,SHADE,x,y,w,h);
  if(w>3&&h>3)ink(c,SLATE,x+1,y+1,w-2,h-2);
  if(h>w){
    ink(c,EDGE,x+2,y+2,1,h-4);
    for(let v=4;v<h-4;v+=5)if(hash2(x,v,175)>.45){
      ink(c,DRY,x+3,y+v,1,2);ink(c,SHADE,x+4,y+v+1,1,2);
    }
  }else{
    for(let u=4;u<w-5;u+=5)if(hash2(u,y,175)>.45){
      ink(c,DRY,x+u,y+2,Math.min(4,w-u-1),1);
      ink(c,SHADE,x+u-1,y+4,3,1);
    }
  }
  ink(c,EDGE,x+1,y+1,w-2);
}
/** Same chipped horizontal picture frame on each physical floor. It is
 * deliberately an open rear artifact, no reflected player, portal or prop
 * that could be mistaken for a walkable ledge. */
function emptyFrame(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number,lower:boolean):void{
  if(!dry(r,tx-3,tx+3,f,4))return;
  const u=px(tx+.5),v=px(f),l=u-39,h=u+39,top=v-58,bottom=v-17;
  // The wooden legs and grounded backing heel make the empty frame read
  // as a film-set prop rather than a door floating above the floor.
  leg(c,l+9,bottom,l+4,v);leg(c,h-9,bottom,h-4,v);
  if(lower){
    stroke(c,SHADE,l+11,bottom+8,h-11,bottom+8,4);
    stroke(c,SLATE,l+13,bottom+8,h-13,bottom+8,2);
  }else{
    stroke(c,SHADE,l+9,bottom+1,l+24,v-4,4);
    stroke(c,EDGE,l+9,bottom+1,l+24,v-4);
  }
  frameRail(c,l,top+6,7,bottom-top-4);
  frameRail(c,h-6,top,7,bottom-top+3);
  frameRail(c,l+9,top,h-l-9,7); // chipped corner, same for both viewpoints
  frameRail(c,l,bottom,h-l+1,7);
  ink(c,RUST,l+4,top+7,3,5);
  ink(c,EDGE,l+3,top+10,2,4);
  for(const [x,y,d] of [[h-8,top+2,-1],[l+2,bottom-2,1],[h-8,bottom-2,-1]] as const){
    ink(c,COPPER,x,y,5,2);ink(c,RUST,x+(d<0?3:0),y+2,2,3);
    ink(c,SHADE,x+2,y,1,1);
  }
  for(const x of [l+16,h-13]){
    ink(c,COPPER,x,top+2,3,3);
    ink(c,SHADE,x+1,top+3,1);
    ink(c,COPPER,x,bottom+2,3,3);
  }
  for(let i=0;i<3;i++)ink(c,CHALK,h-5,top+12+i*8,2,2);
  // Frayed rear cloth fragments, deliberately short and asymmetrical.
  // Their thread ends are visibly stapled to the actual frame rail.
  for(let x=l+9;x<l+23;x++){
    const h0=(lower?8:17)+Math.floor(hash2(x,175,3)*6);
    ink(c,x%3===0?RUST:CLOTH,x,top+7,1,h0);
    if(hash2(x,175,11)>.5)ink(c,EDGE,x,top+7+h0,1,2);
  }
  ink(c,EDGE,l+8,top+7,16,2);
  // The lower side is visibly the other position of the same prop; no
  // scene, reflection, character or story reward is drawn in its opening.
  if(lower){
    const sign=px(F.signature[0]+.5);
    // Copper plate attached to the lower rail precisely behind the
    // runtime read point; the inscription itself is not baked.
    ink(c,SHADE,sign-9,v-15,19,7);
    ink(c,COPPER,sign-8,v-14,17,5);
    ink(c,RUST,sign-7,v-13,15,3);
    ink(c,EDGE,sign-8,v-10,17);
  }
}
function incisedContour(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,flip=false):void{
  if(!dry(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f),d=flip?-1:1;
  // Same broken contour as the Hall, cut into a low rear slate; no
  // baseline bridging empty space or false platform.
  for(let y=0;y<24;y++){
    const w=11-Math.floor(y/3),b=u+d*Math.floor(y/5);
    if(w<2)continue;
    ink(c,SHADE,b-w,v-y-1,w*2+1);
    ink(c,SLATE,b-w+2,v-y-1,w*2-3);
  }
  stroke(c,RUST,u-d*5,v-7,u+d*2,v-12,2);
  stroke(c,CHALK,u+d*2,v-12,u+d*4,v-16,1);
  heel(c,u,v);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++){
    if(!dry(r,x,x,f)||(!all&&hash2(x,f,175)<.72))continue;
    const u=px(x),v=px(f);
    ink(c,SHADE,u+1,v-3,14,3);
    ink(c,DRY,u+3,v-3,10,2);
    if(hash2(x,f,18)>.56)ink(c,EDGE,u+4,v-4,6,1);
  }
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,d:number,f:number):boolean{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return false;
  const u=px(x+(d>0?1:0)),v=px(f),long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.';
  stroke(c,SHADE,u+d*2,v+(long?28:16),u-d*16,v+10,4);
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
    if(b){leg(c,u,v,u,px(b));continue;}
    let roof=f-1;
    while(roof>0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof>5||at(r,x,roof)!=='#'&&!backed(r,l,h,roof))continue;
    const y=px(roof)+5;
    if(v>y){ink(c,SHADE,u-2,y,5,v-y);ink(c,EDGE,u,y,1,v-y);ink(c,COPPER,u-3,v-1,7,2);}
  }
}
function shaft(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,a:number,b:number):void{
  for(let f=a;f<=b;f++)tread(c,r,l,h,f);
}
/** Both branches require exact real Hall/Frame collar. No secret contents
 * exist in neighbor preview or change the old samovar/purse painter. */
export function frameArchitecture(room:RoomDef,hall:RoomDef|undefined,frame:RoomDef|undefined,base?:Painter):Painter|undefined{
  const native=isAuthoredFrame(room),source=isAuthoredUnderHall(room);
  if((!native&&!source)||!frameLinked(source?room:hall,native?room:frame))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();
    if(native){
      emptyFrame(c,room,F.upper[0],F.upper[1]+1,false);
      emptyFrame(c,room,F.view[0],F.view[1]+1,true);
      shaft(c,room,73,76,3,11);shaft(c,room,51,54,11,28);shaft(c,room,73,76,28,47);
      gravel(c,room,43,92,11);gravel(c,room,51,84,28);
      gravel(c,room,35,90,47);
      // Real safe middle catch only, visibly lower than the two lips.
      if(room.rows[28]?.slice(64,69)==='.....'){
        gravel(c,room,63,63,28,true);gravel(c,room,69,69,28,true);gravel(c,room,64,68,32,true);
      }
      for(const [x,f,d] of [[46,11,0],[86,11,1],[57,28,1],[41,47,0],[83,47,1]] as const)
        incisedContour(c,room,x,f,!!d);
    }else{
      shaft(c,room,13,16,23,31);
    }
    c.restore();
  };
}
