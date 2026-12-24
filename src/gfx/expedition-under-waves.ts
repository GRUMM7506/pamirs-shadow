import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {underWavesLinked} from '../story/expedition-under-waves-route';
import {UNDER_WAVES_LAYOUT as W,isAuthoredUnderWaves} from '../world/under-waves-route';
import {isAuthoredRetake} from '../world/retake-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#302831', WOOD='#51454e', EDGE='#79666f', STONE='#69616c';
const RUST='#90656a', CLOTH='#543f49', COPPER='#98796c', DULL='#81717d';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,n=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,x:number,f:number):void{
  ink(c,DARK,x-7,f-4,15,4);ink(c,STONE,x-6,f-4,13,3);ink(c,EDGE,x-4,f-3,9);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<9)return;
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+2,7,v-y-6);ink(c,EDGE,u-2,y+3,1,v-y-8);
  for(let h=y+13;h<v-8;h+=15){ink(c,DARK,u-3,h,7,2);ink(c,COPPER,u-2,h+1,2,1);}
  foot(c,u,v);
}
function rail(c:CanvasRenderingContext2D,x:number,y:number,w:number):void{
  ink(c,DARK,x,y,w,6);ink(c,WOOD,x+1,y+1,w-2,4);ink(c,EDGE,x+2,y+1,w-4,1);
  for(let i=4;i<w-4;i+=5)if(hash2(x,i,178)>.57)ink(c,STONE,x+i,y+3,3);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f)||(!all&&hash2(x,f,178)<.74))continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,STONE,u+3,v-2,10);
    if(hash2(x,f,79)>.64)ink(c,EDGE,u+5,v-3,5);
  }
}
/** Worn but unmistakably empty auditorium chair; angled backrest, torn
 * cushion and two actual feet. No spectator shape or static earned credit. */
function seat(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,broken=false):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f),a=u-12,b=u+10;
  stroke(c,DARK,a+4,v-8,a+2,v-1,3);stroke(c,EDGE,a+4,v-8,a+2,v-1,1);
  stroke(c,DARK,b-4,v-8,b-2,v-1,3);stroke(c,WOOD,b-4,v-8,b-2,v-1,1);
  ink(c,DARK,a,v-13,b-a+1,6);ink(c,WOOD,a+1,v-12,b-a-1,4);
  ink(c,CLOTH,a+2,v-14,b-a-3,3);ink(c,RUST,a+3,v-14,b-a-5,1);
  stroke(c,DARK,a+3,v-10,a-2,v-27,5);
  stroke(c,WOOD,a+3,v-11,a-2,v-26,3);
  stroke(c,EDGE,a+3,v-13,a-1,v-25,1);
  // The seat-back's narrow framed slats are furniture, never a person.
  const end=broken?a+4:a+13;
  stroke(c,DARK,a-2,v-28,end,v-28,4);
  stroke(c,WOOD,a-1,v-27,end,v-27,2);
  if(!broken){
    stroke(c,DARK,end,v-27,end+3,v-15,4);
    stroke(c,WOOD,end,v-27,end+3,v-15,2);
    for(let k=0;k<2;k++)stroke(c,WOOD,a+k,v-23+k*4,end+k,v-23+k*4,2);
  }else{
    stroke(c,RUST,end,v-27,end+4,v-23,2);
  }
  ink(c,DULL,a+5,v-10,9,1);
}
/** Broken backstage picture prop bears the familiar three scratches but
 * remains entirely empty, with no baked reflection or future gate. */
function brokenStand(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,4))return;
  const u=px(x+.5),v=px(f),a=u-27,b=u+27,y=v-45;
  post(c,a+4,y,v);post(c,b-4,y+19,v);
  rail(c,a-1,y,b-a-14);rail(c,a,v-15,b-a+1);
  stroke(c,DARK,b-5,y+19,b-14,y+7,5);stroke(c,WOOD,b-5,y+19,b-14,y+7,3);
  for(let j=0;j<3;j++)ink(c,COPPER,b-8,y+23+j*6,2,2);
  for(let x0=a+8;x0<a+20;x0++){
    const depth=9+Math.floor(hash2(x0,178,9)*7);
    ink(c,x0%3?CLOTH:RUST,x0,y+7,1,depth);
  }
}
/** Low rear clapper pedestal; the active hinged upper arm is rendered
 * entirely by the runtime actor at v−15. */
function clapper(c:CanvasRenderingContext2D,r:RoomDef):void{
  const x=W.clapper[0],u=px(x+.5),v=px(W.clapper[1]+1);
  if(!ground(r,x-1,x+1,W.clapper[1]+1,2))return;
  stroke(c,DARK,u-8,v-12,u-11,v-2,4);stroke(c,WOOD,u-7,v-12,u-10,v-2,2);
  stroke(c,DARK,u+8,v-12,u+11,v-2,4);stroke(c,WOOD,u+8,v-12,u+10,v-2,2);
  foot(c,u-10,v);foot(c,u+10,v);
  ink(c,DARK,u-12,v-14,25,5);ink(c,WOOD,u-11,v-13,23,3);
  ink(c,COPPER,u-9,v-13,2,2);ink(c,COPPER,u+7,v-13,2,2);
}
/** Restrained drapery above the actual right edge of the stage. Its
 * colors are deliberately dark so combat masks and amber tells read. */
function stageDrape(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(!ground(r,l,h,f,4))return;
  const a=px(l+.5),b=px(h+.5),v=px(f),y=v-57;
  post(c,a,y,v);post(c,b,y,v);
  rail(c,a-5,y-1,b-a+11);
  for(const [x,d] of [[a,1],[b,-1]] as const){stroke(c,DARK,x,y+25,x+d*17,y+4,4);stroke(c,EDGE,x,y+24,x+d*17,y+4,1);}
  const lo=a+9,hi=b-8;
  for(let x=lo;x<hi;x++){
    const n=x-lo,k=n/(hi-lo),depth=Math.max(3,Math.round(32*(1-k*.7)+Math.sin(n*.09)*6+hash2(x,178,3)*3));
    const fold=Math.sin(n*.35);
    ink(c,fold>.7?'#654a57':fold>-.4?CLOTH:'#42343e',x,y+7,1,depth);
    if(hash2(x,178,7)>.72)ink(c,EDGE,x,y+7+depth,1,2);
  }
  for(let x=lo;x<hi;x+=10){ink(c,WOOD,x,y+4,3,4);ink(c,COPPER,x+1,y+5,1,2);}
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
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const s of [W.entry,W.stairs]){
    const [a,b]=s.span;for(const f of s.treads)tread(c,r,a,b,f);
  }
  // Seats in the upper audience recess, leaving the entrance and
  // side stair clear. Broken seats have actual missing back boards.
  for(const [x,broken] of [[9,false],[13,true],[18,false],[24,false],[28,true]] as const)seat(c,r,x,11,broken);
  brokenStand(c,r,52,11);
  gravel(c,r,4,57,11);gravel(c,r,31,58,31);
  stageDrape(c,r,53,57,31);
  clapper(c,r);
  // Two old copper wear strips at the physical edge of the dry left
  // refuge: just a staging border, no completion or attack telegraph.
  if(ground(r,37,37,31)){
    const u=px(37),v=px(31);
    ink(c,DARK,u+2,v-4,13,4);ink(c,EDGE,u+3,v-3,11,2);
    ink(c,COPPER,u+4,v-3,2,1);ink(c,COPPER,u+11,v-3,2,1);
  }
}
/** Real mutual Retake–Waves only. Opaque secret previews are left alone;
 * live performers, clapper hinge and earned credits remain runtime. */
export function wavesArchitecture(room:RoomDef,retake:RoomDef|undefined,waves:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredUnderWaves(room),source=isAuthoredRetake(room);
  if((!local&&!source)||!underWavesLinked(source?room:retake,local?room:waves))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else{
      const [a,b]=W.retake;
      for(let f=47;f<=49;f++)tread(c,room,a,b,f);
    }
    c.restore();
  };
}
