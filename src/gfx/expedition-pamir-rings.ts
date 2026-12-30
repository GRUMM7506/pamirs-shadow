import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK06_LAYOUT as L,isAuthoredPamirTrack06} from '../world/pamir-track06-route';
import {isAuthoredPamirTrack05} from '../world/pamir-track05-route';
import {trackSixLinked} from '../story/expedition-pamir-track-six-route';
import {iceReboundLinkedCatchMat} from './expedition-pamir-ice-rebound';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#293644', WOOD='#66555e', HEMP='#a39689', IRON='#43586b',
  STEEL='#8298aa', SNOW='#bacbd8', STONE='#637080', RUST='#9d6663', OCHRE='#c0a181';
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
  for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,197)>.58){
    ink(c,IRON,p(x)+2,p(f)-2,12,2);ink(c,STEEL,p(x)+3,p(f)-2,10);
    if(hash2(x,f,198)>.83)ink(c,SNOW,p(x)+6,p(f)-3,6);
  }
}
/** Exactly one authored native anchor entity and genuine raw air
 * path to supporting roof. Render only the steel suspension,
 * ending at the real ring top. Native Anchor renders the ring,
 * interaction, aim and rope itself; no duplicate or faux ring. */
function ringMount(c:CanvasRenderingContext2D,r:RoomDef,tx:number,ty:number,roof:number,index:0|1):void{
  const ents=r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty)??[];
  if(ents.length!==1||!solid(r,tx,roof)||roof>=ty)return;
  for(let y=roof+1;y<=ty;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),top=p(roof+1),end=p(ty+.5)-4;
  if(end-top<8)return;
  ink(c,DARK,x-9,top,19,7);ink(c,IRON,x-8,top+1,17,5);ink(c,STEEL,x-7,top+1,15);
  bolt(c,x-5,top+3);bolt(c,x+5,top+3);
  // Narrow paired iron chain links follow genuine roof-to-anchor
  // length. They are visually vertical and never a walkable ledge.
  stroke(c,DARK,x,top+5,x,end,4);
  for(let y=top+6;y<end-3;y+=6){
    ink(c,IRON,x-1,y,3,4);ink(c,STEEL,x-2,y+1,1,3);
    ink(c,SNOW,x,y,1,1);
  }
  ink(c,DARK,x-3,end-4,7,5);ink(c,STEEL,x-2,end-3,5,3);
  // Physical stamped tag: one or two short notches; no colored
  // success state or third ring.
  const y=end-14;
  if(y>top+6){
    ink(c,DARK,x-5,y,11,8);ink(c,WOOD,x-4,y+1,9,6);ink(c,OCHRE,x-3,y+1,7);
    for(let i=0;i<=index;i++)ink(c,SNOW,x-2+i*3,y+3,2,3);
  }
}
/** Both real launch/landing edges marked by actual grounded low
 * timber stakes, not arrows or additional interactable objects. */
function stake(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,2))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-24,v);ink(c,DARK,x-6,v-26,13,5);ink(c,IRON,x-5,v-25,11,3);
  ink(c,RUST,x-4,v-17,9,4);ink(c,HEMP,x-4,v-17,8);bolt(c,x,v-21);
}
/** Actual far engraved cord-board mount. Blank cached slate is
 * separate from live earned knot/line/shackle; physically fixed
 * on true support, no floating reward marker. */
function noteMount(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  for(let x=tx-2;x<=tx+2;x++){
    if(!['#','='].includes(at(r,x,f)??''))return;
    for(let y=f-3;y<f;y++)if(at(r,x,y)!=='.')return;
  }
  const x=p(tx+.5),v=p(f),y=v-24;
  for(const d of [-1,1]){
    post(c,x+d*17,v-31,v);
    stroke(c,DARK,x+d*17,v-11,x+d*8,v-28,4);
    stroke(c,WOOD,x+d*17,v-11,x+d*8,v-28,2);bolt(c,x+d*17,v-12);
  }
  for(let j=-14;j<=14;j++){
    const w=22-Math.max(0,Math.abs(j)-11);
    ink(c,DARK,x-w,y+j,2*w+1);
    ink(c,STONE,x-w+1,y+j,2*w-1);
    ink(c,'#718898',x-w+2,y+j,Math.max(1,2*w-5));
    if(j<-10)ink(c,SNOW,x-w+3,y+j,Math.max(1,2*w-7));
    if(j>9)ink(c,IRON,x-w+2,y+j,Math.max(1,2*w-4));
  }
  bolt(c,x-17,y-8);bolt(c,x+17,y+9);
}
/** Native one-way retry/service treads. Structural legs and
 * narrow braces terminate at genuine rock or other real planks. */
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
/** The entire actual catch, either hard bed or real one-way
 * mesh. Woven edge sits on the real contact, never looks like
 * spikes or floor extending through a sealed doorway. */
function catchMesh(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  const hard=r.rows[f]?.slice(a,b+1)==='#'.repeat(b-a+1),soft=r.rows[f]?.slice(a,b+1)==='='.repeat(b-a+1);
  if(!hard&&!soft)return;
  const x=p(a),z=p(b+1),v=p(f),y=hard?v-8:v+4;
  if(soft&&![a,b].every(q=>solid(r,q,f+1)||solid(r,q,f+2)))return;
  for(let u=x;u<z;u+=12){
    const w=Math.min(12,z-u);
    stroke(c,DARK,u,y,u+w-1,y+7,2);stroke(c,DARK,u+w-1,y,u,y+7,2);
    stroke(c,HEMP,u,y,u+w-1,y+7);stroke(c,WOOD,u+w-1,y,u,y+7);
  }
  stroke(c,DARK,x,y,z-1,y,3);stroke(c,HEMP,x,y,z-1,y);stroke(c,IRON,x,y+7,z-1,y+7,2);
  for(let tx=a;tx<=b;tx+=5){
    const u=p(tx+.5);
    if(solid(r,tx,f)||solid(r,tx,f+1)){ink(c,DARK,u-4,v-4,9,4);ink(c,STEEL,u-3,v-3,7,3);}
    else if(at(r,tx,f+1)==='.'&&solid(r,tx,f+2))post(c,u,v+12,p(f+2));
  }
}
/** Grounded snow vista on actual real shelf, asymmetrical
 * double peaks and crest taper down, no remote ring/portals. */
function vista(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,5))return;
  const x=p(a),v=p(f),w=p(b-a+1);
  const peaks=[[0,0],[.11,7],[.21,28],[.32,42],[.40,26],[.48,50],[.53,65],[.58,54],[.65,47],[.71,58],[.79,34],[.89,18],[1,0]] as const;
  const near=[[0,0],[.14,7],[.29,18],[.43,10],[.67,18],[.83,9],[1,0]] as const;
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
      if(a<v-35)ink(c,SNOW,x+i,a,1,Math.min(v-a,3+Math.floor(hash2(i,f,197)*8)));
      if(a<v-26&&hash2(i,197,f)>.55)ink(c,STEEL,x+i,a+7,1,Math.min(8,v-a-7));
    }
    if(b<v){ink(c,'#53677a',x+i,b,1,v-b);ink(c,STONE,x+i,b,1,2);}
  }
}

/** Right-side high landing is a real rock shelf above a dry
 * underpass. Narrow rooted knees are background, preserve actual
 * catch return and leave true next ledge visible. */
function ledgeFoot(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!solid(r,tx,top-1)||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);
  stroke(c,DARK,x,v-5,x+d*13,a+4,5);stroke(c,WOOD,x,v-5,x+d*13,a+4,3);bolt(c,x,a+6);
}
/** Sparse local drying frame in actual maintenance alcove. The
 * folded rope is not another interactive hook or reward. */
function dryingRack(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,4))return;
  const x=p(tx+.5),v=p(f),y=v-47;
  for(const d of [-1,1])post(c,x+d*22,y,v);
  ink(c,DARK,x-27,y-3,55,7);ink(c,WOOD,x-26,y-2,53,5);ink(c,HEMP,x-25,y-2,51);
  for(const [dx,h] of [[-10,24],[10,32]] as const){
    const u=x+dx;
    for(const d of [-1,1]){
      stroke(c,DARK,u+d*5,y+3,u+d*5,y+h-6,4);
      stroke(c,HEMP,u+d*5,y+3,u+d*5,y+h-6,2);
      stroke(c,DARK,u+d*5,y+h-6,u,y+h,3);stroke(c,HEMP,u+d*5,y+h-6,u,y+h);
    }
    ink(c,DARK,u-6,y+4,13,5);ink(c,OCHRE,u-5,y+5,11,3);
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of [[4,12,11],[20,29,12],[30,37,10],[70,77,11],[66,77,29],[71,77,41],[67,77,47]] as const)wear(c,r,a,b,f);
  vista(c,r,4,12,11);
  for(const [a,b,f] of L.roofSteps)treads(c,r,a,b,[f]);
  const [a,b,f]=L.launch;wear(c,r,a,b,f);
  stake(c,r,L.control[0],L.control[1]+1);
  ringMount(c,r,L.first[0],L.first[1],4,0);ringMount(c,r,L.second[0],L.second[1],5,1);
  const [cl,ch,cf]=L.catch;
  for(const tx of [61,65])ledgeFoot(c,r,tx,12,cf,tx===61?1:-1);
  catchMesh(c,r,cl,ch,cf);
  for(const [l,h,y] of [L.leftRecovery,L.rightRecovery])treads(c,r,l,h,[y]);
  const [la,lh,lf]=L.ledge;wear(c,r,la,lh,lf);noteMount(c,r,L.read[0],L.read[1]+1);
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  dryingRack(c,r,74,29);
}
function prior(c:CanvasRenderingContext2D,r:RoomDef):void{
  iceReboundLinkedCatchMat(c,r);
  // Actual former hard seam has a real deliberate one-way mouth;
  // side knees terminate in existing hard stone only.
  const [a,b]=L.prior;treads(c,r,a,b,[47]);
}
/** Exact authored pair only. No cached native hook circles or
 * earned line; prior ice/strike/catch painter is preserved as
 * prefix, with just genuine new mouth and exact old mat redraw. */
export function pamirTrackRingsArchitecture(room:RoomDef,five:RoomDef|undefined,six:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirTrack06(room),old=isAuthoredPamirTrack05(room);
  if((!local&&!old)||!trackSixLinked(old?room:five,local?room:six))return base;
  return(c,lights)=>{
    if(old)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else prior(c,room);
    c.restore();
  };
}
