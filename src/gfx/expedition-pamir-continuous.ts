import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK07_LAYOUT as L,isAuthoredPamirTrack07} from '../world/pamir-track07-route';
import {isAuthoredPamirTrack06} from '../world/pamir-track06-route';
import {trackSevenLinked} from '../story/expedition-pamir-track-seven-route';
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

/** Real rope/iron attachment only to the existing native ring. */
function ringMount(c:CanvasRenderingContext2D,r:RoomDef,tx:number,ty:number,roof:number):void{
  if(r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length!==1||!solid(r,tx,roof))return;
  for(let y=roof+1;y<=ty;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),top=p(roof+1),end=p(ty+.5)-4;
  if(end-top<8)return;
  ink(c,DARK,x-9,top,19,7);ink(c,IRON,x-8,top+1,17,5);ink(c,STEEL,x-7,top+1,15);bolt(c,x-5,top+3);bolt(c,x+5,top+3);
  stroke(c,DARK,x,top+5,x,end,4);
  for(let y=top+6;y<end-3;y+=6){ink(c,IRON,x-1,y,3,4);ink(c,STEEL,x-2,y+1,1,3);ink(c,SNOW,x,y,1);}
  ink(c,DARK,x-3,end-4,7,5);ink(c,STEEL,x-2,end-3,5,3);
}
/** Weathered vertical contact scuffs sit entirely on the exposed
 * physical wall, rather than advertising otherwise solid terrain. */
function face(c:CanvasRenderingContext2D,r:RoomDef,tx:number,a:number,b:number,d:1|-1):void{
  for(let y=a;y<=b;y++)if(solid(r,tx,y)&&at(r,tx+d,y)==='.'){
    const x=p(tx+(d===1?1:0)),v=p(y);
    ink(c,IRON,d===1?x-4:x,v+1,4,12);
    ink(c,STEEL,d===1?x-2:x,v+1,2,12);
    stroke(c,STONE,d===1?x-4:x+3,v+3,d===1?x-1:x,v+7);
    if(hash2(tx,y,198)>.4)ink(c,SNOW,d===1?x-1:x,v+3,1,6);
  }
}
/** A real supported slab has two narrow grounded structural
 * knees wherever its underside is air over the actual lower bed. */
function shelfSupport(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!solid(r,tx,top-1)||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);stroke(c,DARK,x,v-6,x+d*14,a+4,5);stroke(c,WOOD,x,v-6,x+d*14,a+4,3);bolt(c,x,a+6);
}
/** The locked plain staff is a real grounded object, not a
 * pennant or hidden interaction marker. The live flag painter
 * draws the cloth only after the full uninterrupted trial. */
function staff(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number,finish:boolean):void{
  if(!dry(r,tx,tx,f,4))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-49,v);
  ink(c,DARK,x-6,v-52,13,7);ink(c,IRON,x-5,v-51,11,5);ink(c,STEEL,x-4,v-51,9);
  bolt(c,x,v-39);bolt(c,x,v-23);
  if(!finish){ink(c,RUST,x-6,v-31,13,5);ink(c,HEMP,x-6,v-31,13);}
  else {ink(c,WOOD,x-7,v-11,15,4);ink(c,OCHRE,x-6,v-11,13);}
}
/** Compact sheltered bench, actually rooted on dry bed. No
 * extra interaction; the nearby authored sign is independent. */
function bench(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-1,tx+1,f,2))return;
  const x=p(tx+.5),v=p(f);
  for(const d of [-1,1])post(c,x+d*13,v-16,v);
  ink(c,DARK,x-21,v-17,43,7);ink(c,WOOD,x-20,v-16,41,5);ink(c,HEMP,x-19,v-16,39);
  for(let j=0;j<11;j++){
    const w=14-Math.abs(j-5);
    ink(c,DARK,x-w,v-28+j,2*w+1);ink(c,RUST,x-w+1,v-28+j,2*w-1);
    if(j===2||j===8)ink(c,HEMP,x-w+2,v-28+j,2*w-4);
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of [[4,9,11],[18,29,11],[30,44,13],[45,59,10],[60,69,13],[70,88,11],[44,55,43],[56,65,46],[66,79,44]] as const)wear(c,r,a,b,f);
  for(const [a,b,f] of L.roofSteps)treads(c,r,a,b,[f]);
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  const [lx,la,lb]=L.leftWall,[rx,ra,rb]=L.rightWall;
  face(c,r,lx,la,lb,1);face(c,r,rx,ra,rb,-1);
  staff(c,r,L.control[0],L.control[1]+1,false);
  const [a,b,f]=L.ceiling;
  for(let tx=a;tx<=b;tx++)if(solid(r,tx,f)&&at(r,tx,f+1)==='.'){
    const u=p(tx),v=p(f+1);ink(c,IRON,u+2,v-3,12,3);ink(c,STEEL,u+3,v-2,8);
  }
  ringMount(c,r,L.ring[0],L.ring[1],34);
  const [cl,ch,cf]=L.catch;catchMesh(c,r,cl,ch,cf);
  for(const [l,h,fy] of L.recovery)treads(c,r,l,h,[fy]);
  const [fl,fh,ff]=L.facet;
  for(const tx of [fl,fh]){
    let y=ff+1;while(y<cf&&solid(r,tx,y))y++;
    shelfSupport(c,r,tx,y,cf,tx===fl?1:-1);
  }
  const [ll,lh,lf]=L.ledge;
  for(const tx of [ll,lh])shelfSupport(c,r,tx,lf+1,cf,tx===ll?1:-1);
  staff(c,r,L.read[0],L.read[1]+1,true);
  bench(c,r,7,44);vista(c,r,66,79,44);
}
function prior(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [a,b]=L.prior;treads(c,r,a,b,[47]);
}
/** Exact Expedition pair. Prior room's existing scene is kept
 * in order, with only the genuinely added lower collar. */
export function pamirTrackContinuousArchitecture(room:RoomDef,six:RoomDef|undefined,seven:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirTrack07(room),old=isAuthoredPamirTrack06(room);
  if((!local&&!old)||!trackSevenLinked(old?room:six,local?room:seven))return base;
  return(c,lights)=>{
    if(old)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else prior(c,room);
    c.restore();
  };
}
