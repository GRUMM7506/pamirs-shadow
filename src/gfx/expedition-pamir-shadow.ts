import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK08_LAYOUT as L,isAuthoredPamirTrack08} from '../world/pamir-track08-route';
import {isAuthoredPamirTrack07} from '../world/pamir-track07-route';
import {trackEightLinked} from '../story/expedition-pamir-track-eight-route';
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

/** Actual illuminated receiving mat lies on the entire physical
 * hard catch. No imaginary projection beyond its boundaries;
 * pale worn canvas makes the actual dark moving shadow readable. */
function projectionBed(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,1))return;
  const x=p(a),z=p(b+1),v=p(f);
  ink(c,DARK,x,v-13,z-x,13);ink(c,'#b6b1a5',x+1,v-12,z-x-2,10);
  ink(c,'#d0c6b2',x+2,v-12,z-x-4,2);ink(c,HEMP,x+1,v-3,z-x-2,2);
  for(let u=x+5;u<z-4;u+=5){
    const y=v-10+Math.floor(hash2(u,f,199)*6);ink(c,'#a19e95',u,y,2);if(hash2(u,f,200)>.6)ink(c,'#ddd1ba',u+2,y,1);
  }
  for(let tx=a;tx<=b;tx+=4){const u=p(tx+.5);ink(c,WOOD,u-3,v-3,7,3);ink(c,HEMP,u-2,v-3,5);}
}
/** Grounded support posts and knees only under actual slabs. */
function support(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!solid(r,tx,top-1)||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);stroke(c,DARK,x,v-6,x+d*14,a+4,5);stroke(c,WOOD,x,v-6,x+d*14,a+4,3);bolt(c,x,a+6);
}
/** Read station is a real small tent in the native alpine
 * textile palette; its empty fabric panel has no outline until
 * the actor's genuine local trial result, no generic box. */
function tent(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,4))return;
  const x=p(tx+.5),v=p(f),top=v-54;
  for(const d of [-1,1])post(c,x+d*29,v-34,v);
  // Triangular roof, stitched canvas hanging between real knees.
  for(let j=0;j<54;j++){
    const w=Math.min(32,Math.floor(j*1.5)+2);
    ink(c,DARK,x-w,top+j,w*2+1);
    if(j>1&&j<53)ink(c,j<21?'#756b6b':'#8b7a72',x-w+2,top+j,w*2-3);
    if(j>21&&j<53){ink(c,'#99867a',x-22,top+j,43);if(j===24||j===49)ink(c,HEMP,x-22,top+j,43);}
  }
  stroke(c,DARK,x-34,v-32,x,top,3);stroke(c,DARK,x,top,x+34,v-32,3);
  stroke(c,HEMP,x-32,v-32,x,top+2);stroke(c,HEMP,x,top+2,x+32,v-32);
  for(const d of [-1,1]){
    stroke(c,DARK,x+d*28,v-32,x+d*37,v-2,2);stroke(c,HEMP,x+d*28,v-32,x+d*37,v-2);
    ink(c,IRON,x+d*37-2,v-4,5,4);
  }
  ink(c,DARK,x-23,v-5,47,5);ink(c,WOOD,x-22,v-4,45,4);
}
/** Actual launch post, locally scaled in the existing style. */
function marker(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,3))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-35,v);ink(c,DARK,x-6,v-38,13,7);ink(c,IRON,x-5,v-37,11,5);ink(c,STEEL,x-4,v-37,9);
  ink(c,RUST,x-6,v-21,13,5);ink(c,OCHRE,x-6,v-21,12);bolt(c,x,v-29);
}
/** Load-bearing header and side bolts attached only to the true
 * overhang; the foreground fabric itself is live spatial art. */
function header(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  for(let tx=a;tx<=b;tx++)if(!solid(r,tx,f)||at(r,tx,f+1)!=='.')return;
  const x=p(a),z=p(b+1),v=p(f+1);
  ink(c,DARK,x,v-3,z-x,5);ink(c,IRON,x+1,v-2,z-x-2,4);ink(c,HEMP,x+2,v-2,z-x-4);
  for(let tx=a;tx<=b;tx+=3)bolt(c,p(tx+.5),v-1);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of [[3,11,11],[20,27,11],[20,29,28],[30,41,25],[42,56,28],[89,98,28],[99,108,25],[109,118,28]] as const)wear(c,r,a,b,f);
  vista(c,r,3,11,11);
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  const [cl,ch,cf]=L.catch;catchMesh(c,r,cl,ch,cf);projectionBed(c,r,L.shadowPlane[0],L.shadowPlane[1],L.shadowPlane[2]+1);
  const [la,lb,lf]=L.ledge;
  for(const tx of [la,lb])support(c,r,tx,lf+1,cf,tx===la?1:-1);
  const [ra,rb,rf]=L.launch;
  // Solid launch lip may project out over a lower gap. Only
  // attach a brace where a continuous true rock bed exists.
  for(const tx of [ra,rb])support(c,r,tx,rf+1,cf,tx===ra?1:-1);
  for(const [l,h,y] of [L.rightRecovery,...L.leftRecovery])treads(c,r,l,h,[y]);
  marker(c,r,L.control[0],L.control[1]+1);tent(c,r,L.read[0],L.read[1]+1);
  header(c,r,L.overhang[0],L.overhang[1],L.overhang[3]);
}
function collar(c:CanvasRenderingContext2D,r:RoomDef,face:readonly[number,number,number],inward:1|-1):void{
  const [x,a,b]=face,t=p(a),f=p(b+1),u=p(x+(inward===1?0:1));
  for(let j=0;j<=1;j++){
    const tx=x+inward*j;
    if(!solid(r,tx,a-1)||!solid(r,tx,b+1))return;
    for(let y=a;y<=b;y++)if(at(r,tx,y)!=='.')return;
  }
  const l=inward===1?u:u-32;
  ink(c,DARK,l,t-2,32,5);ink(c,IRON,l+1,t-1,30,4);ink(c,STEEL,l+2,t-1,28);
  ink(c,WOOD,l,f-3,32,3);ink(c,HEMP,l+1,f-3,30);
  for(let j=5;j<31;j+=12){bolt(c,l+j,t);ink(c,IRON,l+j-1,f-3,3,3);}
}
/** Exact physically authored reciprocal pair, retaining former
 * continuous-flight art prefix, with only two true collar trims. */
export function pamirTrackShadowArchitecture(room:RoomDef,seven:RoomDef|undefined,eight:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirTrack08(room),old=isAuthoredPamirTrack07(room);
  if((!local&&!old)||!trackEightLinked(old?room:seven,local?room:eight))return base;
  return(c,lights)=>{
    if(old)base?.(c,lights);
    c.save();
    if(local){native(c,room);collar(c,room,L.east,-1);}
    else collar(c,room,L.prior,1);
    c.restore();
  };
}
