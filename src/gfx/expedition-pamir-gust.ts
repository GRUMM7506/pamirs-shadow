import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK02_LAYOUT as L,isAuthoredPamirTrack02} from '../world/pamir-track02-route';
import {isAuthoredPamirTrack} from '../world/pamir-track-route';
import {trackTwoLinked} from '../story/expedition-pamir-track-two-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#2a2d3c', WOOD='#66555e', HEMP='#a39689', IRON='#43586b',
  STEEL='#8298aa', SNOW='#bacbd8', STONE='#637080', COPPER='#a08472';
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
  for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,193)>.58){
    ink(c,IRON,p(x)+2,p(f)-2,12,2);ink(c,STEEL,p(x)+3,p(f)-2,10);
    if(hash2(x,f,194)>.83)ink(c,SNOW,p(x)+6,p(f)-3,6);
  }
}
/** A real short timber pole is deeply seated in true dry terrain;
 * dynamic banner and lower attachment are actor-only. */
function flagPost(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,3))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-36,v);ink(c,DARK,x-5,v-37,11,5);ink(c,STEEL,x-4,v-36,9,3);
  for(const y of [v-31,v-12]){
    ink(c,DARK,x-5,y-2,11,5);ink(c,IRON,x-4,y-1,9,3);ink(c,STEEL,x-4,y-1,8);
    bolt(c,x,y);
  }
}
/** The only static sail furniture is the genuine empty winding
 * stand: two legs on real hard snow, cross beam, pulley receiver.
 * Live cloth/fold are not baked into the backdrop. */
function sailStand(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,4))return;
  const x=p(tx+.5),v=p(f),y=v-41;
  for(const d of [-1,1]){
    post(c,x+d*25,y-3,v);
    stroke(c,DARK,x+d*25,v-18,x+d*12,y+3,5);
    stroke(c,WOOD,x+d*25,v-18,x+d*12,y+3,3);
    bolt(c,x+d*25,v-20);
  }
  ink(c,DARK,x-29,y-5,59,7);ink(c,WOOD,x-28,y-4,57,5);ink(c,HEMP,x-27,y-4,55);
  ink(c,DARK,x+19,y-4,9,9);ink(c,IRON,x+20,y-3,7,7);bolt(c,x+22,y);
  // Tied rope beneath the receiver ends in its actual footing.
  stroke(c,DARK,x+24,y+5,x+24,v-5,3);stroke(c,HEMP,x+24,y+5,x+24,v-5);
  ink(c,DARK,x+17,v-8,15,5);ink(c,COPPER,x+18,v-7,13,3);bolt(c,x+24,v-6);
}
/** Real one-way return braces: attach to actual wall, prior upper
 * plank, or lower real stone. No free-standing false platforms. */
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
        if(y>=f-4&&['#','I','='].includes(at(r,tx,y)??'')){
          const u0=p(tx+.5);stroke(c,DARK,u0,p(y)+4,u0,v+5,3);stroke(c,STEEL,u0,p(y)+4,u0,v+5);bolt(c,u0,v+5);
        }else{
          let z=f+1;while(z<=f+4&&at(r,tx,z)==='.')z++;
          if(z<=f+4&&['#','I','='].includes(at(r,tx,z)??''))post(c,p(tx+.5),v+5,p(z));
        }
      }
    }
  }
}
/** The actual safety mesh is below the actual native catch surface.
 * Rooted only to genuine bed and ledges, no fictional support
 * extending beyond real collision span. */
function net(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number,bed:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  if(![a,b].every(tx=>solid(r,tx,bed)))return;
  for(const tx of [a,b])for(let y=f+1;y<bed;y++)if(at(r,tx,y)!=='.')return;
  const x=p(a),z=p(b+1),v=p(f);
  for(let u=x;u<z;u+=12){
    const w=Math.min(12,z-u);
    stroke(c,DARK,u,v+4,u+w-1,v+12,2);stroke(c,DARK,u+w-1,v+4,u,v+12,2);
    stroke(c,HEMP,u,v+4,u+w-1,v+12);stroke(c,WOOD,u+w-1,v+4,u,v+12);
  }
  stroke(c,DARK,x,v+4,z-1,v+4,3);stroke(c,HEMP,x,v+4,z-1,v+4);stroke(c,IRON,x,v+13,z-1,v+13,2);
  for(const [tx,d] of [[a,-1],[b,1]] as const)if(solid(r,tx+d,f)||solid(r,tx+d,f+1)){
    const u=p(tx+(d>0?1:0));stroke(c,DARK,u-d*3,v+5,u+d*2,v+14,4);
    stroke(c,STEEL,u-d*3,v+5,u+d*2,v+14,2);bolt(c,u+d*2,v+14);
  }
  for(let tx=a;tx<=b;tx+=Math.max(1,Math.min(7,b-tx))){
    if(solid(r,tx,bed)){
      let valid=true;for(let y=f+1;y<bed;y++)if(at(r,tx,y)!=='.')valid=false;
      if(valid){
        const u=p(tx+.5),bottom=p(bed);
        if(bottom-(v+12)<8){
          foot(c,u,bottom);bolt(c,u,v+12);
        }else post(c,u,v+12,bottom);
      }
    }
    if(tx===b)break;
  }
}
/** Recognizable twin snow teeth in the distant native alpine
 * silhouette. Tapers into the actual shelf and never previews
 * another room or an artificial island. */
function vista(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,5))return;
  const x=p(a),v=p(f),w=p(b-a+1);
  const peaks=[[0,0],[.09,7],[.17,20],[.25,30],[.34,18],[.42,50],[.47,70],[.5,47],[.54,31],[.61,59],[.66,75],[.70,57],[.77,28],[.83,22],[.94,12],[1,0]] as const;
  const near=[[0,0],[.18,9],[.35,17],[.53,8],[.72,20],[.84,10],[1,0]] as const;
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
      if(a<v-45)ink(c,SNOW,x+i,a,1,Math.min(v-a,2+Math.floor(hash2(i,f,193)*8)));
      if(a<v-27&&hash2(i,193,f)>.55)ink(c,STEEL,x+i,a+5,1,Math.min(8,v-a-5));
    }
    if(b<v){ink(c,'#53677a',x+i,b,1,v-b);ink(c,STONE,x+i,b,1,2);}
  }
}

/** A low sheltered maintenance bench is purposeful, non-interactive
 * cord storage; no fake duplicate sail, chest or marker. */
function cordBench(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,3))return;
  const x=p(tx+.5),v=p(f);
  post(c,x-16,v-25,v);post(c,x+16,v-25,v);
  ink(c,DARK,x-21,v-26,43,6);ink(c,WOOD,x-20,v-25,41,4);ink(c,HEMP,x-19,v-25,39);
  for(const [dx,rad] of [[-8,9],[9,7]] as const){
    const u=x+dx,y=v-26-rad;
    for(let j=-rad;j<=rad;j++){
      const w=Math.floor(Math.sqrt(rad*rad-j*j));
      ink(c,DARK,u-w,y+j,2*w+1);
      if(w>2)ink(c,HEMP,u-w+1,y+j,2*w-1);
      if(w>4&&Math.abs(j)<rad/2)ink(c,WOOD,u-w+3,y+j,2*w-5);
    }
    ink(c,DARK,u-2,y-2,5,5);ink(c,IRON,u-1,y-1,3,3);
  }
}

function gustNative(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of [...L.lowerBanks,...L.upperBanks])wear(c,r,a,b,f);
  flagPost(c,r,L.first[0],L.first[1]+1);flagPost(c,r,L.second[0],L.second[1]+1);
  sailStand(c,r,L.sail[0],L.sail[1]+1);
  vista(c,r,68,78,25);
  cordBench(c,r,47,25);
  // The two raised hard snow ledges have a real open underpass.
  // Root visible narrow supports on the true hard bed below the
  // safety net, rather than letting hard slabs appear to float.
  for(const [tx,d] of [[89,1],[94,-1],[98,1],[112,-1]] as const){
    if(solid(r,tx,10)&&solid(r,tx,16)&&at(r,tx,15)==='='&&
      [11,12,13,14].every(y=>at(r,tx,y)==='.'||
        tx===L.upperNearRecovery[1]&&y===L.upperNearRecovery[2]&&at(r,tx,y)==='=')){
      const x=p(tx+.5),top=p(11),bottom=p(16);
      post(c,x,top,bottom);
      stroke(c,DARK,x,bottom-5,x+d*18,top+4,5);
      stroke(c,WOOD,x,bottom-5,x+d*18,top+4,3);bolt(c,x,top+6);
    }
  }
  // Native whole safety spans, each actually one-way over true
  // stone; rendered beneath the real support rather than in midair.
  for(const [a,b,f] of [L.lowerNet,L.upperNet])net(c,r,a,b,f,f+1);
  const [a,b,f]=L.lowerRecovery;treads(c,r,a,b,[f]);
  const [u,v,g]=L.upperRecovery;treads(c,r,u,v,[g]);
  // Short new near retry tread hangs from the actual upper right
  // rock shelf, not from the catch net two tiles below.
  const [na,nb,nf]=L.upperNearRecovery;
  if(r.rows[nf]?.slice(na,nb+1)==='='.repeat(nb-na+1)&&solid(r,nb,nf-3)&&
    [nf-2,nf-1].every(y=>at(r,nb,y)==='.')){
    const left=p(na+.5),right=p(nb+.5),top=p(nf-2),bottom=p(nf)+5;
    ink(c,DARK,right-6,top,13,6);ink(c,IRON,right-5,top+1,11,4);bolt(c,right,top+3);
    stroke(c,DARK,right,top+4,right,bottom,4);stroke(c,STEEL,right,top+4,right,bottom,2);
    stroke(c,DARK,right,top+4,left,bottom,4);stroke(c,STEEL,right,top+4,left,bottom,2);
    bolt(c,left,bottom);bolt(c,right,bottom);
  }
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
}
function priorCollar(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [a,b,f]=L.priorCollar.step,[l,h,v]=L.priorCollar.floor;
  wear(c,r,a,b,f);wear(c,r,l,h,v);
  // New little step is cut from the original marker shelf rock;
  // finish only actual grounded cut edges, never alter the old sled.
  if(solid(r,a-1,f)&&solid(r,a,f)&&solid(r,b,f)&&at(r,a,f-1)==='.'&&at(r,b,f-1)==='.'){
    const x=p(a),z=p(f);
    ink(c,IRON,x+3,z-3,10,3);ink(c,STEEL,x+4,z-3,8);
    bolt(c,x-2,z+7);
  }
}
/** Exact new authored static scene, preserving previous Track01
 * art prefix and extending only the real new collar. No new
 * dynamic flag/sail or future Track03 information in cached art. */
export function pamirTrackGustArchitecture(room:RoomDef,one:RoomDef|undefined,two:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirTrack02(room),prior=isAuthoredPamirTrack(room);
  if((!local&&!prior)||!trackTwoLinked(prior?room:one,local?room:two))return base;
  return(c,lights)=>{
    if(prior)base?.(c,lights);
    c.save();
    if(local)gustNative(c,room);
    else priorCollar(c,room);
    c.restore();
  };
}
