import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK05_LAYOUT as L,isAuthoredPamirTrack05} from '../world/pamir-track05-route';
import {isAuthoredPamirTrack04} from '../world/pamir-track04-route';
import {trackFiveLinked} from '../story/expedition-pamir-track-five-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#293644', WOOD='#66555e', HEMP='#a39689', IRON='#43586b',
  STEEL='#8298aa', SNOW='#bacbd8', STONE='#637080', RUST='#9d6663', ICE='#86adbd';
const p=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function solid(r:RoomDef,x:number,y:number):boolean{return ['#','I'].includes(at(r,x,y)??'');}
function dry(r:RoomDef,a:number,b:number,f:number,head=2):boolean{
  for(let x=a;x<=b;x++){
    if(!solid(r,x,f))return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function bolt(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,STEEL,x-1,y-1,3,3);ink(c,SNOW,x-1,y-1,2);
}
function foot(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-7,y-4,15,4);ink(c,IRON,x-6,y-3,13,3);ink(c,STEEL,x-5,y-3,11);
}
function post(c:CanvasRenderingContext2D,x:number,y:number,f:number):void{
  if(f-y<8)return;
  ink(c,DARK,x-4,y,9,f-y);ink(c,WOOD,x-3,y+1,7,f-y-1);
  ink(c,HEMP,x-2,y+3,1,Math.max(1,f-y-8));ink(c,IRON,x+1,y+5,2,Math.max(1,f-y-10));
  for(let i=y+15;i<f-7;i+=17)ink(c,DARK,x+1,i,2,3);
  foot(c,x,f);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,196)>.58){
    ink(c,IRON,p(x)+2,p(f)-2,12,2);ink(c,STEEL,p(x)+3,p(f)-2,10);
    if(hash2(x,f,197)>.83)ink(c,SNOW,p(x)+6,p(f)-3,6);
  }
}
/** Real one-way path treads attach to actual terrain/previous
 * plank, never a false platform or reward. */
function treads(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
  for(const f of fs)for(let x=a;x<=b;){
    if(at(r,x,f)!=='='){x++;continue;}
    const l=x;while(x<=b&&at(r,x,f)==='=')x++;const h=x-1,v=p(f);
    for(const [tx,d] of [[l,-1],[h,1]] as const){
      const u=p(tx+(d===1?1:0));
      if(solid(r,tx+d,f)){
        const z=solid(r,tx+d,f+1)?25:13;
        stroke(c,DARK,u+d,v+z,u-d*18,v+5,5);stroke(c,WOOD,u,v+z-1,u-d*18,v+5,3);
        stroke(c,HEMP,u-d,v+z-1,u-d*18,v+5);bolt(c,u-d*5,v+6);
      }else{
        let y=f-1;while(y>=f-4&&at(r,tx,y)==='.')y--;
        if(y>=Math.max(0,f-4)&&['#','I','='].includes(at(r,tx,y)??'')){
          const u0=p(tx+.5);stroke(c,DARK,u0,p(y)+4,u0,v+5,3);stroke(c,STEEL,u0,p(y)+4,u0,v+5);bolt(c,u0,v+5);
        }else{
          let z=f+1;while(z<=f+4&&at(r,tx,z)==='.')z++;
          if(z<=f+4&&['#','I','='].includes(at(r,tx,z)??''))post(c,p(tx+.5),v+5,p(z));
        }
      }
    }
  }
}
/** Actual slick run only. Fine frosted streaks run along the
 * genuine raw ice contact; no hints crossing real void. */
function iceRun(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='I'.repeat(b-a+1))return;
  for(let x=a;x<=b;x++){
    if(at(r,x,f-1)!=='.')continue;
    const u=p(x),v=p(f);
    stroke(c,ICE,u+1,v-2,u+13,v-2);
    if(hash2(x,f,196)>.3)stroke(c,SNOW,u+2,v-3,u+9,v-3);
    ink(c,STEEL,u+11,v-2,3);
  }
}
/** Real approach/edge mark anchored to native contact, low
 * enough for desktop and portrait camera. No arrows or fake
 * obstacles; paint bands on a physical little survey stake. */
function stake(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,2))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-24,v);ink(c,DARK,x-6,v-26,13,5);ink(c,IRON,x-5,v-25,11,3);
  ink(c,RUST,x-4,v-17,9,4);ink(c,HEMP,x-4,v-17,8);bolt(c,x,v-21);
}
/** Quiet real slate witness is fixed on returned shelf. Its
 * genuine angular crack is live and only appears after completed
 * physical sequence; cached slate is plain, not a spoiler. */
function noteSlate(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  for(let x=tx-1;x<=tx+1;x++){
    if(!['#','='].includes(at(r,x,f)??''))return;
    for(let y=f-2;y<f;y++)if(at(r,x,y)!=='.')return;
  }
  const x=p(tx+.5),v=p(f),y=v-16;
  for(const d of [-1,1]){
    post(c,x+d*12,v-17,v);
    stroke(c,DARK,x+d*12,v-7,x+d*7,v-20,4);
    stroke(c,WOOD,x+d*12,v-7,x+d*7,v-20,2);bolt(c,x+d*12,v-7);
  }
  // Nonrectangular cracked-rock profile, calm weathered slate,
  // no early angular fracture or textual reward.
  for(let j=-13;j<=13;j++){
    const w=17-Math.max(0,Math.abs(j)-9);
    ink(c,DARK,x-w,y+j,2*w+1);
    ink(c,STONE,x-w+1,y+j,2*w-1);
    ink(c,'#718898',x-w+2,y+j,Math.max(1,2*w-5));
    if(j<-9)ink(c,SNOW,x-w+3,y+j,Math.max(1,2*w-7));
    if(j>8)ink(c,IRON,x-w+2,y+j,Math.max(1,2*w-4));
  }
  bolt(c,x-13,y-7);bolt(c,x+13,y+8);
}
/** Physical hard lower safety shelf. Continuous soft edge does
 * not resemble teeth/spikes, and covers only actual floor. */
function catchMat(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)==='#'.repeat(b-a+1))drawCatchMat(c,a,b,f);
}
function drawCatchMat(c:CanvasRenderingContext2D,a:number,b:number,f:number):void{
  const x=p(a),z=p(b+1),v=p(f),y=v-8;
  for(let u=x;u<z;u+=12){
    const w=Math.min(12,z-u);
    stroke(c,DARK,u,y,u+w-1,y+7,2);stroke(c,DARK,u+w-1,y,u,y+7,2);
    stroke(c,HEMP,u,y,u+w-1,y+7);stroke(c,WOOD,u+w-1,y,u,y+7);
  }
  stroke(c,DARK,x,y,z-1,y,3);stroke(c,HEMP,x,y,z-1,y);stroke(c,IRON,x,y+7,z-1,y+7,2);
  for(let tx=a;tx<=b;tx+=5){
    const u=p(tx+.5);ink(c,DARK,u-4,v-4,9,4);ink(c,STEEL,u-3,v-3,7,3);
  }
}
/** Preserve the old exact catch mat over the genuinely new
 * one-way descent mouth. The caller proves the strict mutual
 * Track06 link; exact mixed physical floor/air checks prevent
 * duplicates and invalid scenery on the ordinary old hard mat. */
export function iceReboundLinkedCatchMat(c:CanvasRenderingContext2D,r:RoomDef):void{
  if(!isAuthoredPamirTrack05(r)||r.rows[47]?.slice(43,47)!=='='.repeat(4)||
    r.rows[47]?.slice(47,59)!=='#'.repeat(12)||r.rows[46]?.slice(44,59)!=='.'.repeat(15))return;
  drawCatchMat(c,44,58,47);
}
/** Genuine raised rock/platform over dry catch, with anchored
 * narrow knees through actual empty underpass to the hard bed. */
function ledgeFoot(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!['#','I','='].includes(at(r,tx,top-1)??'')||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(!['.','='].includes(at(r,tx,y)??''))return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);
  stroke(c,DARK,x,v-5,x+d*14,a+5,5);stroke(c,WOOD,x,v-5,x+d*14,a+5,3);bolt(c,x,a+5);
}
/** Distinct distant frosted Pamir knoll, anchored at actual
 * broad dry terrace. No framed fake portal or distant passage. */
function vista(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,5))return;
  const x=p(a),v=p(f),w=p(b-a+1);
  const peaks=[[0,0],[.1,7],[.22,18],[.31,35],[.37,29],[.43,47],[.5,65],[.59,53],[.64,61],[.71,36],[.8,35],[.87,19],[1,0]] as const;
  const near=[[0,0],[.12,6],[.28,18],[.42,10],[.66,19],[.85,8],[1,0]] as const;
  function h(k:number,pts:readonly (readonly[number,number])[]):number{
    for(let i=1;i<pts.length;i++)if(k<=pts[i]![0]){
      const [a,y]=pts[i-1]!,[b,z]=pts[i]!;return Math.round(y+(z-y)*(k-a)/(b-a));
    }
    return 0;
  }
  for(let i=0;i<w;i++){
    const k=i/Math.max(1,w-1),a=v-h(k,peaks),b=v-h(k,near);
    if(a<v){
      ink(c,'#435469',x+i,a,1,v-a);
      if(a<v-35)ink(c,SNOW,x+i,a,1,Math.min(v-a,3+Math.floor(hash2(i,f,196)*8)));
      if(a<v-26&&hash2(i,196,f)>.55)ink(c,STEEL,x+i,a+7,1,Math.min(8,v-a-7));
    }
    if(b<v){ink(c,'#53677a',x+i,b,1,v-b);ink(c,STONE,x+i,b,1,2);}
  }
}

/** Small real shelter bench and cloth drying bar beside the
 * existing narrative sign, no duplicate earned glove/reward. */
function shelter(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,4))return;
  const x=p(tx+.5),v=p(f),y=v-47;
  for(const d of [-1,1])post(c,x+d*21,y,v);
  ink(c,DARK,x-26,y-3,53,7);ink(c,WOOD,x-25,y-2,51,5);ink(c,HEMP,x-24,y-2,49);
  for(const [dx,h] of [[-13,19],[6,26]] as const){
    const u=x+dx;
    for(let j=0;j<h;j++){
      const w=10-Math.floor(j/13);
      ink(c,DARK,u-1,y+4+j,w+2);ink(c,RUST,u,y+4+j,w);
      if(j%7===2)ink(c,HEMP,u+1,y+4+j,w-2);
    }
  }
  ink(c,DARK,x-25,v-18,51,5);ink(c,WOOD,x-24,v-17,49,3);ink(c,HEMP,x-23,v-17,47);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of [[4,17,11],[26,29,11],[30,46,13],[47,58,10],[59,71,13],[72,88,11],[6,17,29],[10,17,40],[26,30,40]] as const)wear(c,r,a,b,f);
  vista(c,r,5,16,11);
  shelter(c,r,13,29);
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  const [a,b,f]=L.ice;iceRun(c,r,a,b,f);
  stake(c,r,L.control[0],L.control[1]+1);stake(c,r,b,f);
  // Actual upper reversal ledge hangs from the genuinely solid
  // roof. Its small slate only has a crack when the actor earns it.
  const [l,h,t]=L.ledge;treads(c,r,l,h,[t]);noteSlate(c,r,L.read[0],L.read[1]+1);
  const [cl,ch,cf]=L.catch;
  // Real pale facet's solid base plus genuine crossbrace are
  // supported on actual bed below the dry underpass.
  for(const [x,d] of [[48,1],[50,-1],[53,1],[57,-1]] as const)ledgeFoot(c,r,x,44,cf,d);
  catchMat(c,r,cl,ch,cf);
  for(const [a,b,f] of L.recovery)treads(c,r,a,b,[f]);
}
function prior(c:CanvasRenderingContext2D,r:RoomDef):void{
  // Exact newly opened side seam next to the existing f62 catch.
  // Do not recache the old second net or alter roof/launch art.
  const [x,t,b]=L.prior,f=b+1;
  if(dry(r,x,x,f,1)){
    const u=p(x),v=p(f);
    ink(c,IRON,u+2,v-3,12,3);ink(c,STEEL,u+3,v-3,10);
    if(solid(r,x,t-1)&&at(r,x,t)==='.'){
      ink(c,DARK,u+2,p(t),12,4);ink(c,STEEL,u+3,p(t),10);
      bolt(c,u+4,p(t)+1);bolt(c,u+12,p(t)+1);
    }
  }
}
/** Strict actual authored pair only. Local moving Pogo facet and
 * earned crack are runtime-only; old 04 painter retained as exact
 * prefix, with new collar art scoped to genuine physical doorway. */
export function pamirTrackIceReboundArchitecture(room:RoomDef,four:RoomDef|undefined,five:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirTrack05(room),old=isAuthoredPamirTrack04(room);
  if((!local&&!old)||!trackFiveLinked(old?room:four,local?room:five))return base;
  return(c,lights)=>{
    if(old)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else prior(c,room);
    c.restore();
  };
}
