import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_ROPE_LAYOUT as L,isAuthoredPamirRope} from '../world/pamir-rope-route';
import {isAuthoredPamirTrack10} from '../world/pamir-track10-route';
import {isAuthoredPamirTrack} from '../world/pamir-track-route';
import {ropeTrailLinked} from '../story/expedition-pamir-rope-route';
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
/** The same weathered guide rope aligns across both reciprocal
 * hatches, x13.25 in each local grid. It is a climbing-route
 * visual guide, not a new ladder/hook mechanic or false door.
 * Lashes touch the true native beam and side-wall supports. */
function guideRope(c:CanvasRenderingContext2D,r:RoomDef,from:number,to:number):void{
  const tx=13,x=p(tx)+4,a=p(from),b=p(to);
  for(let y=from;y<to;y++)if(!['.','='].includes(at(r,tx,y)??''))return;
  stroke(c,DARK,x-1,a,x-1,b-1,4);stroke(c,HEMP,x+1,a,x+1,b-1);
  for(let y=a+4;y<b-3;y+=9){ink(c,WOOD,x-1,y,3,2);ink(c,SNOW,x+1,y,1,2);}
  for(let y=from+2;y<to-1;y++)if(at(r,tx,y)==='='){
    const v=p(y);ink(c,DARK,x-4,v-2,9,7);ink(c,WOOD,x-3,v-1,7,5);ink(c,HEMP,x-2,v-1,5,2);
  }
}
/** Visible side lashes drawn only across a true dry air span to
 * a real wall. They slope, so never act as visual ledges. */
function sideLash(c:CanvasRenderingContext2D,r:RoomDef,y:number):void{
  if(!solid(r,10,y)||!solid(r,10,y+1))return;
  for(let tx=11;tx<=13;tx++)if(at(r,tx,y)!=='.'||at(r,tx,y+1)!=='.')return;
  const a=p(11),b=p(13)+4,v=p(y);
  ink(c,DARK,a,v+3,7,12);ink(c,IRON,a+1,v+4,5,10);bolt(c,a+3,v+8);
  stroke(c,DARK,a+4,v+8,b,v+23,3);stroke(c,HEMP,a+4,v+8,b,v+23);
  ink(c,DARK,b-4,v+20,9,7);ink(c,IRON,b-3,v+21,7,5);ink(c,STEEL,b-2,v+21,5);
}
/** Old top and bottom mouths have actual rope lash seated in
 * the same axial lane. No static neighbouring preview added. */
function endpoint(c:CanvasRenderingContext2D,r:RoomDef,f:number,top:boolean):void{
  const x=p(13)+4,v=p(f);
  if(at(r,13,f)!=='=')return;
  const side=top?-1:1,tx=top?12:17;
  if(!solid(r,tx,f)&&at(r,tx,f)!=='=')return;
  const u=p(tx+(top?1:0));
  ink(c,DARK,u+(side>0?-8:0),v-6,8,12);ink(c,IRON,u+(side>0?-7:1),v-5,6,10);
  stroke(c,DARK,u,v-2,x,v+4,4);stroke(c,HEMP,u,v-2,x,v+4,2);bolt(c,x,v+4);
}
/** Meaningful high panorama behind the actual sign. The distant
 * first shelter silhouette is tiny and rooted in the snowy
 * ridge, not a playable doorway or adjacent-room preview. */
function shelterVista(c:CanvasRenderingContext2D,r:RoomDef):void{
  if(!dry(r,29,50,11,5))return;
  vista(c,r,29,50,11);
  const x=p(47),v=p(11)-4;
  for(let j=0;j<9;j++){
    const w=Math.min(9,j+1);ink(c,'#3b4d61',x-w,v-17+j,2*w+1);
    if(j<5)ink(c,'#8297a4',x-w+1,v-17+j,Math.max(1,2*w-1));
  }
  ink(c,'#465b70',x-7,v-8,15,8);ink(c,'#586c7d',x-5,v-7,11,6);
  ink(c,'#9b8b79',x+2,v-6,2,3); // distant warm shutter, not an opening
  ink(c,'#53677a',x-9,v,19,4);
}
function native(c:CanvasRenderingContext2D,r:RoomDef,snow:boolean,sled:boolean):void{
  const [a,b]=L.shaft.span;wear(c,r,19,50,11);wear(c,r,6,10,30);wear(c,r,19,24,48);
  // Continuous guide through exactly the valid physical faces.
  guideRope(c,r,sled?0:1,snow?51:50);
  for(const y of [1,7,13,19,25,31,37,43,47])sideLash(c,r,y);
  treads(c,r,a,b,L.shaft.treads);
  shelterVista(c,r);bench(c,r,24,11);bench(c,r,8,30);postMark(c,r,23,48);
}
function snowSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of L.upperSteps)treads(c,r,a,b,[f]);
  guideRope(c,r,0,9);endpoint(c,r,8,false);
}
function sledSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of L.oldLowerSteps)treads(c,r,a,b,[f]);
  guideRope(c,r,43,51);endpoint(c,r,43,true);
}
/** Exact Expedition-only linked shaft. Each old neighbor keeps
 * its existing native art as prefix; only its real new collar
 * gains the continuous guide. Invalid pairs are never depicted. */
export function pamirRopeArchitecture(room:RoomDef,rope:RoomDef|undefined,snow:RoomDef|undefined,sled:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirRope(room),oldSnow=isAuthoredPamirTrack10(room),oldSled=isAuthoredPamirTrack(room);
  const snowLinked=ropeTrailLinked(local?room:rope,oldSnow?room:snow,'snow');
  const sledLinked=ropeTrailLinked(local?room:rope,oldSled?room:sled,'sled');
  if(local?!snowLinked&&!sledLinked:oldSnow?!snowLinked:oldSled?!sledLinked:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room,snowLinked,sledLinked);
    else if(oldSnow)snowSide(c,room);
    else sledSide(c,room);
    c.restore();
  };
}
