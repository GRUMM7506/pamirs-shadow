import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {mittenLinkedWhiteRidge} from './expedition-pamir-mitten';
import {PAMIR_TRACK04_LAYOUT as L,isAuthoredPamirTrack04} from '../world/pamir-track04-route';
import {isAuthoredPamirTrack03} from '../world/pamir-track03-route';
import {trackFourLinked} from '../story/expedition-pamir-track-four-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#2a2d3c', WOOD='#66555e', HEMP='#a39689', IRON='#43586b',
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
  for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,195)>.55){
    ink(c,IRON,p(x)+2,p(f)-2,12,2);ink(c,STEEL,p(x)+3,p(f)-2,10);
    if(hash2(x,f,196)>.83)ink(c,SNOW,p(x)+6,p(f)-3,6);
  }
}
/** Genuine one-way service treads attach to the actual wall,
 * previous plank or hard lower shelf. No new collision surface. */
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
/** Real underside terminates at the exact exit lip. Worn timber
 * backing and a short scarlet survey band mark the actual end
 * of head obstruction, without arrows, a hanging collider or
 * a graphic extending past the true ceiling. */
function roofLip(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='#'.repeat(b-a+1)||at(r,b+1,f)!=='.')return;
  for(let x=a;x<=b;x++){
    if(at(r,x,f+1)!=='.')continue;
    const u=p(x),v=p(f+1);
    ink(c,DARK,u+1,v,14,3);ink(c,STONE,u+2,v,12,2);
    if((x-a)%2===0){ink(c,STEEL,u+4,v+2,8);bolt(c,u+3,v+1);}
  }
  const x=p(b+1),v=p(f+1);
  // Actual metal lip plate sits directly underneath the last
  // solid tile. It ends exactly at the clear jump passage.
  ink(c,DARK,x-10,v-5,10,8);ink(c,IRON,x-9,v-4,9,7);
  ink(c,RUST,x-8,v-2,8,3);ink(c,SNOW,x-8,v-2,7);bolt(c,x-5,v+1);
}
/** Small actual start/control peg, unobtrusive under the low roof. */
function controlPeg(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,2))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-22,v);ink(c,DARK,x-6,v-24,13,5);ink(c,IRON,x-5,v-23,11,3);
  ink(c,RUST,x-4,v-15,9,4);ink(c,HEMP,x-4,v-15,8);bolt(c,x,v-20);
}
/** Real grounded finish-side rope winding rack; only the live
 * stretched net is dynamic. Its rope tails have a physical
 * attachment to the actual hard high shelf. */
function finishRack(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,3))return;
  const x=p(tx+.5),v=p(f);
  for(const d of [-1,1]){
    post(c,x+d*16,v-30,v);
    stroke(c,DARK,x+d*16,v-15,x+d*6,v-25,4);
    stroke(c,HEMP,x+d*16,v-15,x+d*6,v-25);bolt(c,x+d*16,v-22);
  }
  ink(c,DARK,x-21,v-31,43,6);ink(c,WOOD,x-20,v-30,41,4);ink(c,HEMP,x-19,v-30,39);
  const y=v-17;
  for(let j=-9;j<=9;j++){
    const w=Math.floor(Math.sqrt(81-j*j));ink(c,DARK,x-w,y+j,2*w+1);
    if(w>2)ink(c,WOOD,x-w+1,y+j,2*w-1);
    if(w>4&&j%3===0)ink(c,HEMP,x-w+3,y+j,2*w-5);
  }
  ink(c,DARK,x-3,y-3,7,7);ink(c,IRON,x-2,y-2,5,5);bolt(c,x,y);
  stroke(c,DARK,x+9,y+3,x+15,v-5,3);stroke(c,HEMP,x+9,y+3,x+15,v-5);
}
/** True new net anchors. Left upright is rooted on hard launch,
 * right axle is seated in the actual high ledge cheek. No cached
 * stretched geometry; the live actor alone renders the net. */
function netAnchors(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number,launchFloor:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='.'.repeat(b-a+1))return;
  // Actual launch rock ends at x45; the nominal x46 lip is an
  // open fall column. Root the anchor one tile further back and
  // extend its narrow real tension arm, never support a fake tile.
  const tx=a-2;
  if(!solid(r,tx,launchFloor)||!solid(r,b+1,f))return;
  for(let y=f;y<launchFloor;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),z=p(b+1),v=p(f),base=p(launchFloor),tip=p(a);
  post(c,x,v-3,base);
  stroke(c,DARK,x,base-4,tip,v+1,5);stroke(c,WOOD,x,base-4,tip,v+1,3);
  stroke(c,DARK,x,v-2,tip,v+1,3);stroke(c,STEEL,x,v-2,tip,v+1);
  ink(c,DARK,tip-5,v-5,9,8);ink(c,IRON,tip-4,v-4,7,6);bolt(c,tip,v);
  ink(c,DARK,z-4,v-7,8,15);ink(c,IRON,z-3,v-6,6,13);bolt(c,z-1,v-5);bolt(c,z-1,v+5);
}
/** Hard dry lower catch covered by a taut low mat. No spike-like
 * broken lines; the continuous edge reads as woven safe cloth
 * exactly aligned to the real collision floor. */
function catchMat(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='#'.repeat(b-a+1))return;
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
/** Distant snow guide through actual upper opening. Angular flat
 * ridge with a white crest tapers into real dry shelf, never a
 * floating decorative island or a fake future doorway. */
function vista(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,5))return;
  const x=p(a),v=p(f),w=p(b-a+1);
  const peaks=[[0,0],[.09,7],[.18,21],[.29,41],[.37,25],[.45,54],[.52,62],[.57,59],[.63,58],[.68,54],[.76,33],[.84,25],[.94,9],[1,0]] as const;
  const near=[[0,0],[.13,4],[.31,14],[.45,9],[.65,16],[.82,6],[1,0]] as const;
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
      if(a<v-35)ink(c,SNOW,x+i,a,1,Math.min(v-a,3+Math.floor(hash2(i,f,195)*8)));
      if(a<v-26&&hash2(i,195,f)>.55)ink(c,STEEL,x+i,a+7,1,Math.min(8,v-a-7));
    }
    if(b<v){ink(c,'#53677a',x+i,b,1,v-b);ink(c,STONE,x+i,b,1,2);}
  }
}

/** The two real hard slabs over the dry catch chamber are rooted
 * to that lower stone. Native air/collision remains unchanged. */
function ledgeFoot(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!solid(r,tx,top-1)||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);
  stroke(c,DARK,x,v-5,x+d*17,a+4,6);stroke(c,WOOD,x,v-5,x+d*17,a+4,3);bolt(c,x,a+6);
}
/** A small spare-rope rack in the real dry side recess, unrelated
 * to the optional second net or its earned knot. */
function ropeStand(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,4))return;
  const x=p(tx+.5),v=p(f),y=v-49;
  for(const d of [-1,1])post(c,x+d*24,y,v);
  ink(c,DARK,x-29,y-3,59,7);ink(c,WOOD,x-28,y-2,57,5);ink(c,HEMP,x-27,y-2,55);
  for(const [dx,h] of [[-12,24],[12,34]] as const){
    const u=x+dx;
    for(const d of [-1,1]){
      stroke(c,DARK,u+d*5,y+3,u+d*5,y+h-6,4);stroke(c,HEMP,u+d*5,y+3,u+d*5,y+h-6,2);
      stroke(c,DARK,u+d*5,y+h-6,u,y+h,3);stroke(c,HEMP,u+d*5,y+h-6,u,y+h);
    }
    ink(c,DARK,u-6,y+4,13,5);ink(c,OCHRE,u-5,y+5,11,3);
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of [[7,12,10],[20,27,12],[35,39,12],[40,49,10],[35,43,27],[35,44,39]] as const)wear(c,r,a,b,f);
  vista(c,r,40,49,10);
  ropeStand(c,r,40,27);
  for(const [a,b,f] of L.roofSteps)treads(c,r,a,b,[f]);
  treads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  const [ca,cb,cf]=L.ceiling;roofLip(c,r,ca,cb,cf);
  const [la,lb,lf]=L.launch;wear(c,r,la,lb,lf);
  controlPeg(c,r,L.control[0],L.control[1]+1);
  const [a,b,f]=L.secondNet;netAnchors(c,r,a,b,f,lf);
  const [ha,hb,hf]=L.ledge;wear(c,r,ha,hb,hf);
  finishRack(c,r,L.finish[0],L.finish[1]+1);
  const [cl,ch,cfloor]=L.catch;
  for(const tx of [35,45])ledgeFoot(c,r,tx,lf+1,cfloor,tx===35?1:-1);
  for(const tx of [51,57])ledgeFoot(c,r,tx,hf+5,cfloor,tx===51?1:-1);
  catchMat(c,r,cl,ch,cfloor);
  for(const [a,b,f] of L.recovery)treads(c,r,a,b,[f]);
}
function prior(c:CanvasRenderingContext2D,r:RoomDef):void{
  // Previously visible original ridge remains exactly the same
  // silhouette on this genuine, newly one-way descent mouth.
  mittenLinkedWhiteRidge(c,r);
  treads(c,r,L.priorShaft.span[0],L.priorShaft.span[1],L.priorShaft.treads);
  for(const [a,b,f] of L.priorRecovery)treads(c,r,a,b,[f]);
}
/** Exact authored pair only. Local dynamic second net is not
 * cached. Prior glove/earned marker/white-ridge art is preserved
 * without drawing a duplicate or showing future Track05. */
export function pamirTrackOverhangArchitecture(room:RoomDef,three:RoomDef|undefined,four:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirTrack04(room),old=isAuthoredPamirTrack03(room);
  if((!local&&!old)||!trackFourLinked(old?room:three,local?room:four))return base;
  return(c,lights)=>{
    if(old)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else prior(c,room);
    c.restore();
  };
}
