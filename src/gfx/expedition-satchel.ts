import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {satchelLinked} from '../story/expedition-satchel-route';
import type {RoomDef} from '../world/room';
import {SATCHEL_LAYOUT as S,isAuthoredSatchel} from '../world/satchel-route';
import {isAuthoredSaltStep} from '../world/salt-step-route';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
type Span=readonly [number,number,number];
const DARK='#46443f', SHALE='#71695a', STONE='#a29984', SALT='#c7bfaa';
const TAR='#514439', WOOL='#9f8161', HEMP='#bf9c6f';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const dry=(r:RoomDef,x:number,f:number)=>at(r,x,f)==='#'&&at(r,x,f-1)==='.';
function rect(c:CanvasRenderingContext2D,ink:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function thread(c:CanvasRenderingContext2D,ink:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=ink;line(c,x,y,u,v,w);
}

// The load-bearing seams of the slit go into actual stone above the line.
// Never show an attachment floating in space after terrain is altered.
function suspension(c:CanvasRenderingContext2D,r:RoomDef,[l,h,f]:Span):void{
  if(!Array.from({length:h-l+1},(_,i)=>l+i).every(x=>at(r,x,f)==='='&&at(r,x,f-1)==='.'))return;
  const roofAt=(x:number)=>{
    let y=f-1;
    while(y>=f-4&&at(r,x,y)==='.')y--;
    return y>=f-4&&at(r,x,y)==='#'?y:undefined;
  };
  const left=roofAt(l),right=roofAt(h);
  if(left===undefined||right===undefined)return;
  const y=px(f)+4;
  for(const [x,roof,d] of [[l,left,1],[h,right,-1]] as const){
    const u=px(x+.5),a=px(roof+1);
    // Unequal fastening and diagonally twisted thread differentiate the
    // actual taut rope from the neighbouring grey fragments below.
    rect(c,DARK,u-4,a,9,5);rect(c,STONE,u-2,a+1,5,2);
    thread(c,TAR,u,a+3,u+d*5,y,3);
    thread(c,WOOL,u+1,a+4,u+d*5+1,y-1);
    rect(c,TAR,u+d*5-4,y-3,9,7);
    for(let i=0;i<3;i++)rect(c,i===1?HEMP:WOOL,u+d*5-3,y-2+i*2,7);
  }
  const a=px(l)+2,b=px(h+1)-3;
  for(let x=a;x<b;x+=4){
    const s=Math.floor(Math.sin((x-a)/(b-a)*Math.PI)*2);
    rect(c,TAR,x,y+s-4,Math.min(4,b-x),4);
    rect(c,WOOL,x,y+s-4,Math.min(4,b-x));
    if((x-a)%12===0)rect(c,HEMP,x,y+s-4,2);
  }
}

function ledge(c:CanvasRenderingContext2D,r:RoomDef,[l,h,f]:Span,catching=false):void{
  for(let x=l;x<=h;x++){
    if(!dry(r,x,f))continue;
    const u=px(x),v=px(f),n=hash2(x,f,168);
    // Leave the actual walk surface continuous, with small chips grouped
    // against the lip rather than another painted, untouchable platform.
    rect(c,DARK,u+1,v-2,14,2);
    rect(c,STONE,u+2+(n>.55?2:0),v-2,11);
    if(n>.46)rect(c,SALT,u+4,v-3,2+Math.floor(n*4));
    if(catching&&n>.2){
      const a=u+3+Math.floor(n*5),b=v-1,m=Math.floor(n*3)+1;
      rect(c,SHALE,a-2,b-m-2,5,m+2);
      rect(c,STONE,a-1,b-m-2,3);
      rect(c,DARK,a+3,b-2,4,2);
    }
  }
}

function restTread(c:CanvasRenderingContext2D,r:RoomDef,[l,h,f]:Span,support:number):void{
  // At most one pair of low rear knees. No spine, ladder or fake pole
  // across the deliberate fall into the real dry catch.
  for(const x of [l,h]){
    if(at(r,x,f)!=='='||!dry(r,x,support)||support-f>3)continue;
    let open=true;
    for(let y=f+1;y<support;y++)if(at(r,x,y)!=='.')open=false;
    if(!open)continue;
    const u=px(x+.5),v=px(f)+5,z=px(support),d=x===l?-1:1;
    thread(c,TAR,u,v,u+d*4,z-4,4);
    thread(c,WOOL,u+1,v,u+d*4+1,z-4);
    rect(c,DARK,u+d*4-3,z-3,9,3);
    rect(c,HEMP,u-2,v-1,6,2);
  }
}

function stepBrackets(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h]=S.stepSpine.shaft;
  for(const f of S.stepSpine.treads){
    for(const [x,side] of [[l,-1],[h,1]] as const){
      if(at(r,x,f)!=='='||at(r,x+side,f)!=='#')continue;
      const a=px(x+(side<0?0:1)),v=px(f)+4;
      const u=a+side*2,b=a-side*9;
      thread(c,TAR,u,v+6,b,v,3);
      thread(c,WOOL,u,v+5,b,v);
      rect(c,HEMP,b-1,v,3);
    }
  }
}

/** Only mounted scenery, never the satchel actor, its receipt or a future
 * north mouth. Closed / unvisited preview policy belongs to the compositor. */
export function satchelArchitecture(room:RoomDef,stepRoom:RoomDef|undefined,satchelRoom:RoomDef|undefined,
  base?:Painter):Painter|undefined{
  const native=isAuthoredSatchel(room),step=isAuthoredSaltStep(room)?room:stepRoom;
  if(!satchelLinked(step,native?room:satchelRoom)||(!native&&room!==step))return base;
  return(c,lights)=>{
    if(!native)base?.(c,lights);
    c.save();
    if(native){
      ledge(c,room,S.bagShelf);
      ledge(c,room,S.catch,true);
      ledge(c,room,S.east);
      suspension(c,room,S.strap);
      restTread(c,room,S.toe,S.east[2]);
      restTread(c,room,S.retry,S.catch[2]);
    }else{
      const [x,,bottom]=S.step;
      ledge(c,room,[x+1,S.stepSpine.shaft[0]-1,bottom+1]);
      stepBrackets(c,room);
    }
    c.restore();
  };
}
