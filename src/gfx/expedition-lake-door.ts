import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {LAKE_DOOR_LAYOUT as D,isAuthoredLakeDoor} from '../world/lake-door';
import {isAuthoredWaterlineRock} from '../world/expedition-waterline-rock';
import {isAuthoredHomeStairs} from '../world/expedition-home-stairs';
import {lakeDoorLinked,lakeDoorHookMounted} from '../story/expedition-lake-door-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#29363b', WOOD='#635244', WARM='#937555',
  PALE='#bfa37b', METAL='#596f6d', EDGE='#91a096', ALGAE='#477b77', RUST='#825e4a';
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
function jar(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-5,v-15,11,4);ink(c,PALE,u-4,v-14,9,2);
  ink(c,WOOD,u-3,v-11,7,3);ink(c,DARK,u-8,v-9,17,8);
  ink(c,RUST,u-7,v-8,15,7);ink(c,WARM,u-6,v-7,2,5);ink(c,DARK,u+5,v-7,2,5);
  ink(c,ALGAE,u-5,v-3,11,3);
}
function landingShelf(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,kind:0|1):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1])post(c,u+d*14,v-23,v);
  ink(c,DARK,u-18,v-24,37,5);ink(c,WOOD,u-17,v-23,35,3);ink(c,WARM,u-16,v-23,33);
  if(kind===0)jar(c,u+6,v-24);
  else{
    for(const q of [-8,6]){ink(c,DARK,u+q-6,v-30,13,6);ink(c,METAL,u+q-5,v-29,11,4);ink(c,WARM,u+q-4,v-29,9);}
  }
}
function rockTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [a,z]=D.rockShaft.span,[ml,mh,mf]=D.rockShaft.mouth;
  // Real deliberate descent at old f27; a tiny hinge boot at each
  // end identifies the actual timber, not a new path through rock.
  anchoredTread(c,r,ml,mh,mf);
  if(r.rows[mf]?.slice(ml,mh+1)==='='.repeat(mh-ml+1)){
    for(const [u,d] of [[px(ml),1],[px(mh+1),-1]] as const){
      ink(c,DARK,u+(d<0?-8:0),px(mf)-3,8,5);ink(c,WARM,u+(d<0?-7:1),px(mf)-2,6,2);
    }
  }
  for(const f of D.rockShaft.treads){
    for(let x=a;x<=z;){
      if(at(r,x,f)!=='='){x++;continue;}
      const l=x;while(x<=z&&at(r,x,f)==='=')x++;
      anchoredTread(c,r,l,x-1,f);
    }
  }
  // Two real hard landings break the descent's repeated timber.
  landingShelf(c,r,109,45,0);landingShelf(c,r,104,63,1);
  const [l,h,f]=D.rock;
  for(const x of [l-1,h+1])if(at(r,x,f)==='#'&&at(r,x,f-1)==='.')wear(c,r,x,x,f,true);
}
/** Old HomeStairs water/house art is an unchanged prefix. Only the
 * newly carved dry shoulder, raised wet lip and mounted household
 * hook are dressed. No marks touch the old water at x>=25. */
function stairsTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=D.stairs;
  if(at(r,x,t-1)==='#'&&at(r,x,t)==='.'&&ground(r,x,x+1,b+1,2)){
    ink(c,DARK,px(x),px(t),16,6);ink(c,WOOD,px(x)+1,px(t)+1,14,4);rivet(c,px(x)+7,px(t)+3);
    wear(c,r,x,17,b+1);
  }
  const [l,h,f]=D.stairsLip;wear(c,r,l,h,f,true);
  if(ground(r,h,h,f,2)&&at(r,h+1,f-1)==='~'){
    ink(c,DARK,px(h)+2,px(f)-4,13,4);ink(c,METAL,px(h)+3,px(f)-3,11,3);ink(c,EDGE,px(h)+4,px(f)-3,9);
  }
}
function hookStand(c:CanvasRenderingContext2D,r:RoomDef,lights:SceneGlow[]):void{
  const [hx,hy]=D.hook,u=px(hx+.5),v=px(hy+1);
  if(lakeDoorHookMounted(r)&&ground(r,hx-1,hx+1,hy+1,3)){
    // Low domestic timber stand backs the actual actionable hook at
    // chest height; mechanism itself is not baked into scenery.
    post(c,u-13,v-43,v);post(c,u+13,v-43,v);
    ink(c,DARK,u-17,v-43,35,6);ink(c,WOOD,u-16,v-42,33,4);ink(c,WARM,u-15,v-42,31);
    for(const yy of [v-31,v-18]){ink(c,DARK,u-13,yy,27,5);ink(c,WOOD,u-12,yy+1,25,3);}
    rivet(c,u-12,v-29);rivet(c,u+12,v-29);
    // The warm sconce sits on that same actual frame, not in water.
    ink(c,DARK,u+10,v-39,7,8);ink(c,RUST,u+11,v-38,5,6);ink(c,PALE,u+12,v-37,3,4);
    lights.push({x:u+13,y:v-35,r:36,a:.18,color:'#d6a672',flicker:0});
  }
}
/** Two suspension stiles are rooted in true roof and lower stone,
 * visually tying each existing dry timber rung to the building. */
function doorShaft(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [a,z]=D.shaft.span;
  for(const x of [a+1,z]){
    if(at(r,x,0)!=='#'||at(r,x,28)!=='#')continue;
    let clear=true;for(let y=1;y<28;y++)if(!'.='.includes(at(r,x,y)??'#')){clear=false;break;}
    if(!clear)continue;
    const u=px(x+.5),top=px(1),v=px(28);
    ink(c,DARK,u-8,top,17,6);ink(c,METAL,u-7,top+1,15,4);rivet(c,u-4,top+3);rivet(c,u+4,top+3);
    post(c,u,top+6,v);
    for(const f of D.shaft.treads){
      if(at(r,x,f)!=='=')continue;
      const y=px(f);ink(c,DARK,u-7,y+3,15,5);ink(c,METAL,u-6,y+4,13,3);rivet(c,u,y+5);
    }
  }
  // Lower step is its own real ledge, with a true foundation post.
  for(const x of [21,25])if(at(r,x,25)==='='&&at(r,x,28)==='#'&&at(r,x,26)==='.'&&at(r,x,27)==='.')post(c,px(x+.5),px(25)+4,px(28));
}
/** The low weathered door leaf itself is a solid-looking closed
 * plank leaning on its own feet. The handle is drawn by the actor.
 * No painted opening that could suggest another traversable portal. */
function leaf(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=D.handle,f=y+1;
  if(!ground(r,x-1,x+2,f,3))return;
  const u=px(x+.5),v=px(f),a=u-20,b=u+24,top=v-39;
  // Slanted upper edge, wide lower timber, all grounded on native rock.
  for(let yy=0;yy<39;yy++){
    const inset=Math.floor((39-yy)/9);
    ink(c,DARK,a+inset,top+yy,b-a-2*inset);
    ink(c,WOOD,a+inset+2,top+yy,b-a-2*inset-4);
    if(yy%6===0)ink(c,WARM,a+inset+4,top+yy,Math.max(1,b-a-2*inset-8));
  }
  for(const dx of [-13,17]){
    ink(c,DARK,u+dx-2,top+5,5,34);ink(c,WARM,u+dx-1,top+6,3,32);
    rivet(c,u+dx,top+10);rivet(c,u+dx,v-5);
  }
  // Actual old waterline across the timber, faded turquoise rather
  // than an artificial glowing answer marker.
  ink(c,SEDIMENT_COLOR,a+3,v-13,b-a-6,3);ink(c,ALGAE,a+5,v-13,b-a-10,1);
  for(const z of [a+7,b-7])foot(c,z,v);
}
const SEDIMENT_COLOR='#3c5b5b';
function cordStand(c:CanvasRenderingContext2D,r:RoomDef,lights:SceneGlow[]):void{
  const [x,y]=D.cord,f=y+1,u=px(x+.5),v=px(f);
  if(!ground(r,x-1,x+1,f,2))return;
  post(c,u-13,v-42,v);post(c,u+13,v-42,v);
  ink(c,DARK,u-17,v-42,35,7);ink(c,WOOD,u-16,v-41,33,5);ink(c,WARM,u-15,v-40,31);
  for(const d of [-1,1])rivet(c,u+d*12,v-39);
  ink(c,DARK,u-5,v-41,11,7);ink(c,METAL,u-4,v-40,9,5);rivet(c,u,v-38);
  // Warm domestic lamp is mounted on the right support. No reflection
  // is simulated here: the live ripple belongs to the handle actor.
  ink(c,DARK,u+10,v-35,8,11);ink(c,RUST,u+11,v-34,6,9);ink(c,PALE,u+12,v-33,4,7);
  lights.push({x:u+14,y:v-29,r:42,a:.22,color:'#d9ac72',flicker:0});
}
/** Actual raised chamber jamb is always neutral. A retracting shutter
 * and local furniture are dynamic, so no bedroom hint is baked in. */
function bedroomFrame(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=D.shutter,f=b+1;
  if(at(r,x,t-1)!=='#'||at(r,x,f)!=='#')return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.')return;
  const a=px(x),v=px(f),top=px(t);
  ink(c,DARK,a-5,top,26,7);ink(c,WOOD,a-4,top+1,24,5);ink(c,WARM,a-3,top+2,22);
  for(const d of [-1,1]){
    const u=a+(d===1?19:-3);
    ink(c,DARK,u-2,top+7,5,v-top-7);ink(c,WOOD,u-1,top+8,3,v-top-8);ink(c,WARM,u,top+9,1,v-top-11);
    rivet(c,u,top+10);foot(c,u,v);
  }
}
function wetPocket(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,t,h,b]=D.pool;
  // Sediment follows real submerged stone; never put a full artificial
  // mirror panel in the pool or invent a breathing bubble.
  for(let x=l;x<=h;x++)if(at(r,x,b)==='~'&&at(r,x,b+1)==='#'){
    const a=px(x),v=px(b+1);ink(c,DARK,a+2,v-3,12,3);ink(c,ALGAE,a+4,v-3,8);
  }
  for(const [x,d] of [[l-1,1],[h+1,-1]] as const){
    for(let y=t;y<=b;y++)if(at(r,x,y)==='#'&&at(r,x+d,y)==='~'){
      const u=px(x+(d===1?1:0)),z=px(y);
      ink(c,DARK,u+(d<0?-4:0),z+1,4,14);ink(c,ALGAE,u+(d<0?-3:1),z+3,2,10);
    }
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef,lights:SceneGlow[]):void{
  doorShaft(c,r);leaf(c,r);cordStand(c,r,lights);wetPocket(c,r);bedroomFrame(c,r);
  wear(c,r,11,58,28);
  // Old traces on the dry lower passage stay subdued, separate from
  // the raised-room secret and intentionally not climbable.
  for(const x of [31,38,52])if(ground(r,x-1,x+1,28,2))jar(c,px(x+.5),px(28));
}
/** Only actual, independent reciprocal links. Preserve every old base
 * mark, and never paint secret furniture into a neighboring preview. */
export function lakeDoorArchitecture(room:RoomDef,door:RoomDef|undefined,neighbors:{rock?:RoomDef;stairs?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredLakeDoor(room),sourceR=isAuthoredWaterlineRock(room),sourceS=isAuthoredHomeStairs(room);
  const linkedR=lakeDoorLinked(local?room:door,sourceR?room:neighbors.rock,'rock');
  const linkedS=lakeDoorLinked(local?room:door,sourceS?room:neighbors.stairs,'stairs');
  const hook=sourceS&&lakeDoorHookMounted(room);
  if(!(local&&(linkedR||linkedS)||sourceR&&linkedR||sourceS&&(linkedS||hook)))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room,lights);else if(sourceR)rockTrim(c,room);
    else {if(linkedS)stairsTrim(c,room);if(hook)hookStand(c,room,lights);}
    c.restore();
  };
}
