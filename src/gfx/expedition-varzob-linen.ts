import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {VARZOB_LINEN_LAYOUT as L,isAuthoredVarzobLinen} from '../world/linen-route';
import {isAuthoredMillDrying} from '../world/expedition-mill-drying';
import {isAuthoredMillRoof} from "../world/expedition-mill-roof";
import {linenLinked} from '../story/expedition-linen-route';
import {linenSecretSheetFrame} from './varzob-linen';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#382f35', WOOD='#705244', HEMP='#ad9070', IRON='#4b5354',
  STEEL='#8d9999', SNOW='#cfb58e', RUST='#a3765e';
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
/** A real supported slab has two narrow grounded structural
 * knees wherever its underside is air over the actual lower bed. */
function shelfSupport(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!solid(r,tx,top-1)||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);stroke(c,DARK,x,v-6,x+d*14,a+4,5);stroke(c,WOOD,x,v-6,x+d*14,a+4,3);bolt(c,x,a+6);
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
/** Thin overhead rail and genuine stone-rooted hangers for the
 * native moving linen. Never a broad ledge or duplicate body. */
function dryingRail(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,roof:number,f:number):void{
  for(let x=a;x<=b;x++){
    if(!solid(r,x,roof))return;
    for(let y=roof+1;y<=f;y++)if(at(r,x,y)!=='.')return;
  }
  const x=p(a),z=p(b+1),v=p(f),top=p(roof+1);
  stroke(c,DARK,x,v,z-2,v,2);stroke(c,HEMP,x,v,z-1,v);
  for(const tx of [a,b]){
    const u=p(tx+.5);ink(c,DARK,u-8,top,17,6);ink(c,IRON,u-7,top+1,15,4);bolt(c,u-5,top+2);bolt(c,u+5,top+2);
    stroke(c,DARK,u,top+5,u,v,4);stroke(c,STEEL,u+1,top+5,u+1,v);ink(c,DARK,u-4,v-4,9,7);ink(c,WOOD,u-3,v-3,7,5);ink(c,HEMP,u-2,v-3,5);
  }
}
/** Small real grounded drying rack, empty until the actor's
 * genuine discovery shows Nasiba's parchment. No fake reward
 * or glowing prop is cached in static scenery. */
function mapMount(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+1,f,4))return;
  const x=p(tx+.5),v=p(f),top=v-43;
  for(const d of [-1,1])post(c,x+d*20,top,v);
  ink(c,DARK,x-25,top-3,51,7);ink(c,WOOD,x-24,top-2,49,5);ink(c,HEMP,x-23,top-2,47);
  stroke(c,DARK,x-19,top+4,x+19,top+4,2);stroke(c,HEMP,x-19,top+4,x+19,top+4);
  for(const d of [-1,1]){
    stroke(c,DARK,x+d*20,v-7,x+d*11,v-19,3);stroke(c,HEMP,x+d*20,v-7,x+d*11,v-19);bolt(c,x+d*20,v-7);
  }
}
/** A low physical wooden load cradle sits on the actual staging
 * floor. The dynamic actor's load, carry or release is never
 * duplicated as baked-in artwork. */
function cradle(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-1,tx+1,f,2))return;
  const x=p(tx+.5),v=p(f);
  for(const d of [-1,1]){
    ink(c,DARK,x+d*14-4,v-8,9,8);ink(c,WOOD,x+d*14-3,v-7,7,7);ink(c,HEMP,x+d*14-2,v-7,5);
  }
  ink(c,DARK,x-19,v-6,39,6);ink(c,WOOD,x-18,v-5,37,5);ink(c,HEMP,x-17,v-5,35);bolt(c,x-14,v-4);bolt(c,x+14,v-4);
}
function mixedCatch(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;){
    if(at(r,x,f)!=='#'){x++;continue;}const l=x;while(x<=b&&at(r,x,f)==='#')x++;
    catchMesh(c,r,l,x-1,f);
  }
}
/** Existing gallery's new roof opening is indicated by one
 * live billowing sheet, with two ordinary limp sheets attached
 * to this real actual ceiling. No local exit preview, glow or
 * second actor. The actual moving cue is drawn by runtime. */
function oldDryingSheets(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const tx of [10,19]){
    if(!solid(r,tx,23))return;
    for(let y=24;y<=26;y++)if(at(r,tx,y)!=='.')return;
  }
  for(const x of [10,11,12,17,18,19])for(let y=24;y<=26;y++)if(at(r,x,y)!=='.')return;
  const left=p(10),right=p(20),v=p(24)+2;
  stroke(c,DARK,left,v,right-2,v,2);stroke(c,HEMP,left,v,right-1,v);
  for(const tx of [10,19]){
    const x=p(tx+.5);ink(c,DARK,x-7,v-6,15,6);ink(c,WOOD,x-6,v-5,13,4);bolt(c,x-4,v-3);bolt(c,x+4,v-3);
    stroke(c,DARK,x,v-2,x,v+3,3);stroke(c,HEMP,x+1,v-2,x+1,v+3);
  }
  linenSecretSheetFrame(c,p(11.5),v,28,32,0);
  linenSecretSheetFrame(c,p(18.5),v,28,32,0);
}
/** The short genuine post-load recovery rises from the actual
 * lower bed. Each end is rooted independently; never suspend
 * the lower tread from the upper (an unsupported visual loop). */
function settledRetry(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [lo,hi]=L.settledRecovery,[a,b,f]=lo,bed=L.catch[2];
  for(const tx of [a,b]){
    if(at(r,tx,f)!=='='||!solid(r,tx,bed))continue;
    let clear=true;for(let y=f+1;y<bed;y++)if(at(r,tx,y)!=='.')clear=false;
    if(!clear)continue;
    const u=p(tx+.5),v=p(f),bottom=p(bed);
    post(c,u,v+5,bottom);bolt(c,u,v+6);
    if(at(r,tx,hi[2])!=='=')continue;
    for(let y=hi[2]+1;y<f;y++)if(at(r,tx,y)!=='.')clear=false;
    if(!clear)continue;
    const top=p(hi[2]);post(c,u,top+5,v);bolt(c,u,top+6);
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [a,b,cf]=L.catch;mixedCatch(c,r,a,b,cf);
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  for(const [l,h,f] of [L.rightRecovery,L.nearRecovery])treads(c,r,l,h,[f]);
  settledRetry(c,r);
  treads(c,r,L.bottom[0],L.bottom[1],[cf]);
  for(const [l,h,f] of [L.launch,L.ledge])for(const tx of [l,h])shelfSupport(c,r,tx,f+1,cf,tx===l?1:-1);
  cradle(c,r,L.pickup[0],L.pickup[1]+1);mapMount(c,r,L.read[0],L.read[1]+1);
  dryingRail(c,r,L.nearSettled[0],L.near[1],17,19);
  dryingRail(c,r,L.far[0],L.far[1],7,14);
  wear(c,r,48,58,31);wear(c,r,41,47,27);wear(c,r,18,21,16);
}
function dryingSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of L.dryingSteps)treads(c,r,a,b,[f]);
  oldDryingSheets(c,r);
}
function roofSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  treads(c,r,L.oldRoof[0],L.oldRoof[1],L.roofSteps);
  bench(c,r,138,32);
}
/** Exact authored reciprocal secret. Preserve every old static
 * painter as prefix; only physical new notch and hidden gallery
 * clue are added. Never cache the neighboring secret interior. */
export function varzobLinenArchitecture(room:RoomDef,linen:RoomDef|undefined,drying:RoomDef|undefined,roof:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredVarzobLinen(room),oldDry=isAuthoredMillDrying(room),oldRoof=isAuthoredMillRoof(room);
  const dryingLinked=linenLinked(local?room:linen,oldDry?room:drying,'drying');
  const roofLinked=linenLinked(local?room:linen,oldRoof?room:roof,'roof');
  if(local?!dryingLinked&&!roofLinked:oldDry?!dryingLinked:oldRoof?!roofLinked:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else if(oldDry)dryingSide(c,room);
    else roofSide(c,room);
    c.restore();
  };
}
