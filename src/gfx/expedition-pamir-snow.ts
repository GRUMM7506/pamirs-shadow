import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK10_LAYOUT as L,isAuthoredPamirTrack10} from '../world/pamir-track10-route';
import {isAuthoredPamirTrack09} from '../world/pamir-track09-route';
import {trackTenLinked} from '../story/expedition-pamir-track-ten-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#293644', WOOD='#66555e', HEMP='#a39689', IRON='#43586b',
  STEEL='#8298aa', SNOW='#bacbd8', STONE='#637080', RUST='#9d6663';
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
  drawVista(c,a,b,f);
}
function drawVista(c:CanvasRenderingContext2D,a:number,b:number,f:number):void{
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

/** The true new linked roof collar contains genuine one-way treads
 * over the old panorama. Keep its exact previous background draw
 * calls (terrain treads still render over it), without allowing an
 * invented wall or unlinked scene to trigger the redraw. */
export function snowLinkedPanorama(c:CanvasRenderingContext2D,r:RoomDef):void{
  if(!isAuthoredPamirTrack10(r)||r.rows[0]?.slice(13,17)!=='....'||r.rows[1]?.slice(13,17)!=='....'||r.rows[3]?.slice(13,17)!=='====')return;
  for(let x=6;x<=19;x++){
    if(!solid(r,x,11))return;
    for(let y=6;y<11;y++)if(at(r,x,y)!==(x>=13&&(y===6||y===8)?'=':'.'))return;
  }
  drawVista(c,6,19,11);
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
/** A real supported slab has two narrow grounded structural
 * knees wherever its underside is air over the actual lower bed. */
function shelfSupport(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!solid(r,tx,top-1)||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);stroke(c,DARK,x,v-6,x+d*14,a+4,5);stroke(c,WOOD,x,v-6,x+d*14,a+4,3);bolt(c,x,a+6);
}
/** Broad but subdued weathered support along the true roof lip.
 * The underside remains visible as real solid geometry, no fake
 * extension or extra spikes. */
function lip(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,y:number):void{
  for(let tx=a;tx<=b;tx++)if(solid(r,tx,y)&&at(r,tx,y+1)==='.'){
    const x=p(tx),v=p(y+1);ink(c,DARK,x+2,v-4,12,4);ink(c,IRON,x+3,v-3,10,3);ink(c,STEEL,x+4,v-3,8);
    if(hash2(tx,y,201)>.5)bolt(c,x+7,v-3);
  }
}
/** The local rest is actual bench and folded blanket, a small
 * warm human trace on safe real bed and not a floating item. */
function bench(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-1,tx+1,f,2))return;
  const x=p(tx+.5),v=p(f);
  for(const d of [-1,1])post(c,x+d*13,v-16,v);
  ink(c,DARK,x-21,v-17,43,7);ink(c,WOOD,x-20,v-16,41,5);ink(c,HEMP,x-19,v-16,39);
  for(let j=0;j<11;j++){
    const w=14-Math.abs(j-5);ink(c,DARK,x-w,v-28+j,2*w+1);ink(c,RUST,x-w+1,v-28+j,2*w-1);
    if(j===2||j===8)ink(c,HEMP,x-w+2,v-28+j,2*w-4);
  }
}
/** Distinct grounded stake at the start of the three snow
 * exercises. Low enough to keep the real pale facet visible. */
function postMark(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,2))return;
  const x=p(tx+.5),v=p(f);post(c,x,v-27,v);ink(c,DARK,x-6,v-30,13,6);ink(c,IRON,x-5,v-29,11,4);
  ink(c,HEMP,x-5,v-16,11,3);bolt(c,x,v-23);
}
/** Mixed catch at the exact physical reciprocal lower hatch.
 * Paint each genuinely hard section. The real one-way mouth is
 * kept clear, with its own grounded side braces rather than
 * a fictitious continuous hard bed across the descending exit. */
function mixedCatch(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;){
    if(!solid(r,x,f)){x++;continue;}
    const l=x;while(x<=b&&at(r,x,f)==='#')x++;
    if(x===l){x++;continue;}
    catchMesh(c,r,l,x-1,f);
  }
}
/** The actual end rope is supported by the small real grounded
 * release cleat and an overhead side pulley. Descending line
 * follows clear x86 beside, not through, the high hard ledge.
 * Nothing static anticipates whether the player has released it. */
function ropeMount(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,2)||!solid(r,tx+4,f-3)||!solid(r,tx+4,f+12))return;
  for(let x=tx;x<=tx+4;x++)for(let y=f-2;y<f;y++)if(at(r,x,y)!=='.')return;
  for(let y=f;y<f+12;y++)if(at(r,tx+4,y)!=='.')return;
  const x=p(tx+.5),v=p(f),u=x+64,y=v-18,top=p(f-2);
  post(c,x,v-28,v);ink(c,DARK,x-7,v-30,15,6);ink(c,IRON,x-6,v-29,13,4);ink(c,STEEL,x-5,v-29,11);
  bolt(c,x,y);ink(c,WOOD,x-8,y+4,17,4);ink(c,HEMP,x-7,y+4,15);
  ink(c,DARK,u-8,top,17,5);ink(c,IRON,u-7,top+1,15,3);bolt(c,u-5,top+2);bolt(c,u+5,top+2);
  stroke(c,DARK,u,top+4,u,y,4);stroke(c,STEEL,u+1,top+4,u+1,y);
  ink(c,DARK,u-5,y-3,11,8);ink(c,IRON,u-4,y-2,9,6);ink(c,STEEL,u-3,y-2,7);ink(c,HEMP,u-2,y+1,5,2);
}
function native(c:CanvasRenderingContext2D,r:RoomDef,linkedRoof:boolean):void{
  wear(c,r,6,19,11);wear(c,r,20,30,11);wear(c,r,35,53,11);wear(c,r,35,44,27);
  if(linkedRoof) snowLinkedPanorama(c,r);else vista(c,r,6,19,11);
  bench(c,r,16,11);bench(c,r,40,27);
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  postMark(c,r,L.control[0],L.control[1]+1);
  postMark(c,r,L.retry1[0],L.retry1[1]+1);postMark(c,r,L.retry2[0],L.retry2[1]+1);
  const [cl,ch,cf]=L.catch;mixedCatch(c,r,cl,ch,cf);
  for(const [l,h,f] of [L.pogoRecovery,...L.ringRecovery,...L.doubleRecovery])treads(c,r,l,h,[f]);
  treads(c,r,L.bottom[0],L.bottom[1],[49]);
  for(const [l,h,f] of [L.launch,L.facet,L.band1,L.band2,L.band3]){
    for(const tx of [l,h]){
      let y=f+1;while(y<cf&&solid(r,tx,y))y++;
      shelfSupport(c,r,tx,y,cf,tx===l?1:-1);
    }
  }
  ringMount(c,r,L.first[0],L.first[1],34);ringMount(c,r,L.second[0],L.second[1],34);
  lip(c,r,L.ceiling[0],L.ceiling[1],L.ceiling[2]);
  ropeMount(c,r,L.rope[0],L.rope[1]+1);
}
function prior(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of L.priorSteps)treads(c,r,a,b,[f]);
}
/** Exact authored reciprocal pair. Preserve previous windbreak
 * painter as prefix and add real roof hatch supports only. */
export function pamirTrackSnowArchitecture(room:RoomDef,nine:RoomDef|undefined,ten:RoomDef|undefined,base?:Painter,linkedRoof=false):Painter|undefined{
  const local=isAuthoredPamirTrack10(room),old=isAuthoredPamirTrack09(room);
  if((!local&&!old)||!trackTenLinked(old?room:nine,local?room:ten))return base;
  return(c,lights)=>{
    if(old)base?.(c,lights);
    c.save();
    if(local)native(c,room,linkedRoof);
    else prior(c,room);
    c.restore();
  };
}
