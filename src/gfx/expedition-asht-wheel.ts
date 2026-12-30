import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {ASHT_WHEEL_LAYOUT as L,isAuthoredAshtWheel} from '../world/asht-wheel-route';
import {isAuthoredShears} from '../world/shears-route';
import {isAuthoredBrokenSpur} from '../world/expedition-broken-spur';
import {ashtWheelLinked} from '../story/expedition-asht-wheel-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#433b34', WOOD='#806b50', HEMP='#b8a17b', SLATE='#71695c',
  CHALK='#c6b99a', BRASS='#b49362', WOOL='#b49a85', RED='#886254', COOL='#597070', COOL_EDGE='#94aaa0';
const p=(x:number)=>Math.round(x*TILE);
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
function bolt(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-2,v-1,5,3);ink(c,BRASS,u-1,v-1,3,2);ink(c,CHALK,u,v-1,1);
}
function lash(c:CanvasRenderingContext2D,u:number,y:number,w=9):void{
  ink(c,DARK,u-Math.floor(w/2)-1,y,w+2,5);ink(c,HEMP,u-Math.floor(w/2),y+1,w,3);
  stroke(c,CHALK,u-3,y+1,u+3,y+3);stroke(c,WOOD,u+3,y+1,u-3,y+3);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number,cool=false):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,cool?COOL:SLATE,u-6,v-3,13,3);ink(c,cool?COOL_EDGE:HEMP,u-5,v-3,11);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number,cool=false):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y+3,9,v-y-3);ink(c,cool?COOL:WOOD,u-3,y+1,7,v-y-4);
  ink(c,cool?COOL_EDGE:HEMP,u-2,y+4,1,v-y-9);ink(c,DARK,u-1,y,3,3);
  for(let q=y+16;q<v-7;q+=17)ink(c,DARK,u+1,q,2,3);
  foot(c,u,v,cool);
}
function floorWear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,cool=false):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)&&hash2(x,f,190)>.44){
    const u=p(x),v=p(f);ink(c,cool?COOL:SLATE,u+2,v-2,12,2);
    ink(c,cool?COOL_EDGE:CHALK,u+3+Math.floor(hash2(x,f,190)*5),v-2,5);
  }
}
/** Braces follow only actual one-way slats and nearby true stone.
 * Where a plank has no adjacent stone, use a real footing immediately
 * below rather than an ungrounded beam or false ledge. */
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,cool=false):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=p(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=p(x+(d===1?1:0));
    if(at(r,x+d,f)==='#'){
      const b=v+(at(r,x+d,f+1)==='#'?24:13);
      ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);
      stroke(c,DARK,u-d,b,u-d*18,v+5,4);stroke(c,cool?COOL:WOOD,u-d,b,u-d*18,v+5,2);
      stroke(c,cool?COOL_EDGE:HEMP,u,b-1,u-d*18,v+5);bolt(c,u-d*4,v+7);
    }else{
      let b=f+1;while(b<=f+4&&at(r,x,b)==='.')b++;
      if(b<=f+4&&at(r,x,b)==='#')post(c,p(x+.5),v+4,p(b),cool);
    }
  }
}
function mountedTreads(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,fs:readonly number[],cool=false):void{
  for(const f of fs)for(let x=l;x<=h;){
    if(at(r,x,f)!=='='){x++;continue;}
    const a=x;while(x<=h&&at(r,x,f)==='=')x++;
    tread(c,r,a,x-1,f,cool);
  }
}
function woolRail(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,3))return;
  const u=p(x+.5),v=p(f);
  for(const d of [-1,1])post(c,u+d*26,v-43,v);
  ink(c,DARK,u-30,v-44,61,7);ink(c,WOOD,u-29,v-43,59,5);ink(c,HEMP,u-28,v-42,57);
  for(const d of [-1,1])lash(c,u+d*26,v-42,7);
  // Small uneven woven panels, with muted wool geometry. Their edges
  // hang distinctly rather than looking like rectangular rock walls.
  for(const [dx,w,h,col] of [[-20,18,27,WOOL],[3,17,23,RED]] as const){
    for(let y=0;y<h;y++){
      const a=u+dx+Math.floor(y/12),z=w-Math.floor(y/12);
      ink(c,DARK,a-1,v-38+y,z+2);ink(c,col,a,v-38+y,z);
      if(y===1||y===h-3||y%7===3)ink(c,HEMP,a+1,v-38+y,z-2);
      if(y%9===5){ink(c,CHALK,a+4,v-38+y,2);ink(c,WOOD,a+z-5,v-38+y,2);}
    }
  }
}
function woolSpool(c:CanvasRenderingContext2D,u:number,v:number,r:number):void{
  for(let y=-r;y<=r;y++){
    const w=Math.floor(Math.sqrt(r*r-y*y));ink(c,DARK,u-w,v+y,2*w+1);
    if(w>1)ink(c,WOOL,u-w+1,v+y,2*w-1);
    if(Math.abs(y)<=1&&w>2)ink(c,HEMP,u-w+2,v+y,2*w-3);
  }
  ink(c,DARK,u-2,v-2,5,5);ink(c,WOOD,u-1,v-1,3,3);
}
function workBench(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=p(x+.5),v=p(f);
  for(const d of [-1,1])post(c,u+d*13,v-21,v);
  ink(c,DARK,u-18,v-23,37,5);ink(c,WOOD,u-17,v-22,35,3);ink(c,HEMP,u-16,v-22,33);
  woolSpool(c,u-7,v-23-6,6);woolSpool(c,u+7,v-23-5,5);
  // Actual shearing supplies, not a new NPC or item to collect.
  stroke(c,DARK,u+3,v-24,u+15,v-36,3);stroke(c,SLATE,u+3,v-24,u+15,v-36);
  stroke(c,DARK,u+3,v-24,u+12,v-37,3);stroke(c,SLATE,u+3,v-24,u+12,v-37);
}
/** A real dry stone/wood stop under the wheel frame. No moving deck
 * is baked into this mount. */
function pressureStand(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=p(x+.5),v=p(f);
  for(const d of [-1,1])post(c,u+d*13,v-35,v);
  ink(c,DARK,u-17,v-36,35,6);ink(c,WOOD,u-16,v-35,33,4);ink(c,HEMP,u-15,v-34,31);
  for(const d of [-1,1])lash(c,u+d*13,v-34,7);
  ink(c,DARK,u-14,v-8,29,5);ink(c,SLATE,u-13,v-7,27,3);
  // Small rigid pivot attached to the actual work stand. The actor
  // supplies the moving wooden handle and timing state, not this rack.
  ink(c,DARK,u-7,v-24,15,9);ink(c,IRON_PLACEHOLDER,u-6,v-23,13,7);bolt(c,u,v-20);
}
const IRON_PLACEHOLDER='#6e6456';
/** The far worker's actual rack starts empty. A returned pole is
 * dynamic and only appears when the actor really completes the work. */
function receivingRack(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=p(x+.5),v=p(f);
  for(const d of [-1,1])post(c,u+d*16,v-25,v);
  ink(c,DARK,u-20,v-23,41,4);ink(c,WOOD,u-19,v-22,39,2);ink(c,HEMP,u-18,v-22,37);
  for(const d of [-1,1])lash(c,u+d*16,v-24,7);
  // Quiet empty slots: no flag or promise of another path.
  ink(c,DARK,u-13,v-18,27,3);ink(c,SLATE,u-12,v-17,25,1);
}

/** The level bridge travels along a genuine high rail, driven by the
 * rotating axle below. Near/far staves stand on the actual hard deck,
 * the central axle beam meets real roof and real pit floor. Moving
 * board/rope/spokes are only the actor's dynamic painter. */
function wheelRig(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [,left,f]=L.launch,[right,,farF]=L.far,[hx,hy]=L.bridge.anchor,[cl,ch,cf]=L.catch;
  const rail=5.5,roof=2;
  if(f!==farF||hx<cl||hx>ch||!ground(r,left,left,f,3)||!ground(r,right,right,farF,3)||!ground(r,hx-1,hx+1,cf,2)||at(r,hx,roof)!=='#')return;
  for(let y=roof+1;y<cf;y++)if(at(r,hx,y)!=='.')return;
  for(let x=left;x<=right;x++)if(at(r,x,5)!=='.'||at(r,x,6)!=='.')return;
  const a=p(left+.5),b=p(right+.5),u=p(hx+.5),v=p(rail),pivot=p(hy+.5),top=p(roof+1),bottom=p(cf);
  // Grounded outer timber, with a small diagonal knee into each true
  // bank. Actual central beam meets the roof and dry catch floor.
  for(const [x,d] of [[a,-1],[b,1]] as const){
    post(c,x,v-5,p(f));lash(c,x,v-3,9);
    stroke(c,DARK,x,p(f)-21,x+d*13,p(f)-3,4);stroke(c,WOOD,x,p(f)-21,x+d*13,p(f)-3,2);
  }
  ink(c,DARK,u-9,top,19,7);ink(c,SLATE,u-8,top+1,17,5);bolt(c,u-5,top+4);bolt(c,u+5,top+4);
  post(c,u,top+7,bottom);lash(c,u,v-3,9);
  stroke(c,DARK,u,bottom-4,u-16,pivot+4,4);stroke(c,WOOD,u,bottom-4,u-16,pivot+4,2);
  stroke(c,DARK,u,bottom-4,u+16,pivot+4,4);stroke(c,WOOD,u,bottom-4,u+16,pivot+4,2);
  // Real narrow guide for the moving support. No flat native contact
  // is drawn at the actual bridge floor f9 before the actor paints it.
  stroke(c,DARK,a,v,b,v,4);stroke(c,HEMP,a,v,b,v,1);
  for(const q of [a,u,b])lash(c,q,v-2,7);
  ink(c,DARK,u-7,pivot-8,15,17);ink(c,SLATE,u-6,pivot-7,13,15);bolt(c,u,pivot);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  // The quiet real connector is separate from the optional work bay.
  floorWear(c,r,2,57,12);woolRail(c,r,26,12);workBench(c,r,35,12);woolRail(c,r,51,12);
  for(const [a,b,f] of [L.launch,L.far,L.catch])floorWear(c,r,a,b,f);
  const [rl,rh]=L.roofShaft.span,[fl,fh]=L.floorShaft.span;
  mountedTreads(c,r,rl,rh,L.roofShaft.treads);mountedTreads(c,r,fl,fh,L.floorShaft.treads);
  const [a,b,f]=L.recovery;tread(c,r,a,b,f);
  pressureStand(c,r,L.control[0],L.control[1]+1);wheelRig(c,r);
  // One real worker is rendered by the actor, only this grounded
  // empty rack is cached. Its returned cargo sits at x84.5/f9−18.
  receivingRack(c,r,L.returnPole[0]+2,L.returnPole[1]+1);
}
/** The genuine hard rest at f41 is carried by two knees from the
 * actual lower wool-room sill at x99/f44. This ledge lost its old
 * side wall where the new alcove was carved, so show its real load
 * path rather than a hanging lump of masonry. */
function shearsHardRest(c:CanvasRenderingContext2D,r:RoomDef):void{
  const l=100,h=105,f=41,base=44,root=99;
  if(r.rows[f]?.slice(l,h+1)!=='#'.repeat(h-l+1)||!ground(r,root,root,base,2))return;
  for(let x=l;x<=h;x++)for(let y=f+1;y<base;y++)if(at(r,x,y)!=='.')return;
  const a=p(root+.5),v=p(base),top=p(f+1);post(c,a,top,v);
  for(const x of [l+1,h]){
    const u=p(x+.5);ink(c,DARK,u-5,top,11,5);ink(c,WOOD,u-4,top+1,9,3);
    stroke(c,DARK,a,v-4,u,top+4,5);stroke(c,WOOD,a,v-4,u,top+4,3);stroke(c,HEMP,a,v-5,u,top+3);
  }
  bolt(c,a,v-7);
}
function shearsTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const S=L.shearsShaft,[l,h,f]=S.mouth;
  tread(c,r,l,h,f);
  if(r.rows[f]?.slice(l,h+1)==='='.repeat(h-l+1)){
    for(const [u,d] of [[p(l),1],[p(h+1),-1]] as const){
      ink(c,DARK,u+(d<0?-8:0),p(f)-3,8,5);ink(c,HEMP,u+(d<0?-7:1),p(f)-2,6,2);
    }
  }
  mountedTreads(c,r,S.span[0],S.span[1],S.treads);shearsHardRest(c,r);
  const [a,,z,b]=L.shearsRack,base=b+1,[nx,ny]=L.rackNote;
  // Distinct genuine dry rest sections break the long shaft; no
  // fabricated objects in the old untouched area or behind stone.
  for(const f2 of [29,41])for(let x=S.span[0];x<=S.span[1];x++){
    if(at(r,x,f2)==='#'&&at(r,x,f2-1)==='.')floorWear(c,r,x,x,f2);
  }
  if(ground(r,a,z,base,2)){
    floorWear(c,r,a,z,base);woolRail(c,r,a+3,base);workBench(c,r,z-4,base);
    if(r.ents?.some(e=>e.type==='sign'&&e.x===nx&&e.y===ny)){
      const u=p(nx+.5),v=p(base);post(c,u,v-29,v);ink(c,DARK,u-9,v-30,19,12);ink(c,WOOD,u-8,v-29,17,10);ink(c,HEMP,u-7,v-29,15);
    }
  }
}
/** Lake Spur newly linked roof. Keep cool iron/stone color and leave
 * its actual old wind, nose and lookout untouched. */
function spurTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h]=L.spurShaft.span;
  mountedTreads(c,r,l,h,L.spurShaft.treads,true);
  // The old open ridge has no side wall at f6/f9. Hang those two
  // real treads from the actually wall-mounted f3 timber, using
  // narrow iron ties only where the full raw supports exist.
  const fs=L.spurShaft.treads;
  if(fs.length===3&&fs.every(f=>r.rows[f]?.slice(l,h+1)==='='.repeat(h-l+1))&&at(r,l-1,fs[0])==='#'&&at(r,h+1,fs[0])==='#'){
    for(const x of [l,h]){
      const a=p(x+.5),top=p(fs[0])+4,bottom=p(fs.at(-1)!)+4;
      if(Array.from({length:fs.at(-1)!-fs[0]-1},(_,i)=>fs[0]+1+i).some(y=>!'.='.includes(at(r,x,y)??'#')))continue;
      ink(c,DARK,a-2,top,5,bottom-top);ink(c,COOL,a-1,top+1,3,bottom-top-1);ink(c,COOL_EDGE,a,top+2,1,bottom-top-3);
      for(const f of fs){ink(c,DARK,a-4,p(f)+3,9,5);ink(c,COOL,a-3,p(f)+4,7,3);bolt(c,a,p(f)+5);}
    }
  }
  const [a,b,f]=L.spur;
  if(r.rows[f]?.slice(a,b+1)==='.'.repeat(b-a+1))for(const x of [a-1,b+1]){
    if(at(r,x,f)==='#'&&at(r,x,f+1)==='.'){
      ink(c,DARK,p(x)+3,p(f+1),10,5);ink(c,COOL,p(x)+4,p(f+1)+1,8,3);
    }
  }
}
/** Exact physical independent links only. Preserve old painter calls
 * before any new rooted trims, and never advertise a neighboring
 * secret or cache dynamic work/worker state into the static scene. */
export function ashtWheelArchitecture(room:RoomDef,wheel:RoomDef|undefined,neighbors:{shears?:RoomDef;spur?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredAshtWheel(room),sourceS=isAuthoredShears(room),sourceP=isAuthoredBrokenSpur(room);
  const linkedS=ashtWheelLinked(local?room:wheel,sourceS?room:neighbors.shears,'shears');
  const linkedP=ashtWheelLinked(local?room:wheel,sourceP?room:neighbors.spur,'spur');
  if(!(local&&(linkedS||linkedP)||sourceS&&linkedS||sourceP&&linkedP))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(sourceS)shearsTrim(c,room);else spurTrim(c,room);c.restore();
  };
}
