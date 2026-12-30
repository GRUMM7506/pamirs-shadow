import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {FANN_WAVES_LAYOUT as L,isAuthoredFannWaves} from '../world/fann-waves';
import {isAuthoredFannChain} from '../world/fann-chain';
import {isAuthoredFannSump} from '../world/fann-sump';
import {fannWavesLinked} from '../story/expedition-fann-waves-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#302739', IRON='#554b60', EDGE='#897c91', WOOD='#6a515b',
  BRASS='#ad8d70', PALE='#cdb69a';
const px=(x:number)=>Math.round(x*TILE);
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
function bolt(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,BRASS,x-1,y-1,3,2);ink(c,PALE,x,y-1,1);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,IRON,u-6,v-3,13,3);ink(c,EDGE,u-5,v-3,11);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,every=false):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)&&(every||hash2(x,f,185)>.57)){
    const a=px(x),v=px(f);ink(c,DARK,a+2,v-2,12,2);ink(c,IRON,a+3,v-2,10);
  }
}
function mineral(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,tall=22):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const [dx,w,h] of [[-8,8,13],[0,12,tall],[9,8,16]] as const){
    for(let y=0;y<h;y++){
      const n=Math.floor((h-y)*w/(2*h));
      ink(c,y<h/2?'#574961':'#6a5b76',u+dx-n,v-1-y,2*n+1);
      if(y>3&&n>1)ink(c,'#927d9c',u+dx-1,v-1-y,1);
    }
    ink(c,IRON,u+dx-w/2,v-2,w,2);
  }
}
function restRack(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1]){
    ink(c,DARK,u+d*17-3,v-36,7,36);ink(c,WOOD,u+d*17-2,v-35,5,32);
    ink(c,EDGE,u+d*17-1,v-34,1,30);foot(c,u+d*17,v);
  }
  ink(c,DARK,u-22,v-36,45,6);ink(c,IRON,u-21,v-35,43,4);bolt(c,u-16,v-33);bolt(c,u+16,v-33);
  for(const [dx,w,h] of [[-10,10,14],[6,8,22]] as const){
    stroke(c,WOOD,u+dx,v-31,u+dx+2,v-31+h,2);
    ink(c,DARK,u+dx-w/2,v-34,w,5);ink(c,IRON,u+dx-w/2+1,v-33,w-2,3);
  }
}
/** Stair brackets attach only to native one-way timber and true side
 * wall. The lower tread terminates at the safe stone landing. */
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=px(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=px(x+(d===1?1:0));
    if(at(r,x+d,f)==='#'){
      const b=v+(at(r,x+d,f+1)==='#'?24:13);
      ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);
      stroke(c,DARK,u+d,b,u-d*18,v+5,4);stroke(c,WOOD,u+d,b,u-d*18,v+5,2);
      stroke(c,EDGE,u,b-1,u-d*18,v+5);bolt(c,u-d*4,v+7);
    }
  }
}
/** Mounted roof rail: real contiguous empty headroom and ceiling
 * bearings. No lamp or engraved reward in the cached static scene. */
function lampRail(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h,f]=L.lamp,roof=17;
  for(let x=l;x<=h;x++){
    if(at(r,x,roof)!=='#')return;
    for(let y=roof+1;y<=f+2;y++)if(at(r,x,y)!=='.')return;
  }
  const a=px(l+.5),b=px(h+.5),y=px(f),top=px(roof+1);
  for(const u of [a,b]){
    ink(c,DARK,u-9,top,19,7);ink(c,IRON,u-8,top+1,17,5);bolt(c,u-5,top+4);bolt(c,u+5,top+4);
    ink(c,DARK,u-4,top+7,9,y-top-4);ink(c,IRON,u-2,top+7,5,y-top-5);
    ink(c,EDGE,u-1,top+8,1,y-top-6);
    ink(c,DARK,u-8,y-7,17,13);ink(c,IRON,u-7,y-6,15,11);bolt(c,u,y-3);
  }
  ink(c,DARK,a,y-3,b-a,6);ink(c,IRON,a+1,y-2,b-a-2,3);ink(c,EDGE,a+2,y-2,b-a-4);
  for(let x=a+13;x<b-8;x+=17)ink(c,DARK,x,y,3,2);
  // Unmarked empty dock, clear physical stop. The lamp actor comes
  // back here, its own actual earned plate is not shown by this art.
  ink(c,DARK,a-11,y-7,22,3);ink(c,BRASS,a-8,y-6,17);
  for(const d of [-1,1])ink(c,IRON,a+d*9-1,y-5,3,9);
}
/** Real hardware supporting the stop chain from a dry floor. Its loop
 * and braced post mark a retreat/abort, not a gate or fake obstacle. */
function cancelChain(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.control,f=y+1,u=px(x+.5),v=px(f);
  if(!ground(r,x-1,x+1,f,2))return;
  const a=u-10,top=v-42;
  foot(c,a,v);foot(c,u+10,v);
  ink(c,DARK,a-4,top,9,v-top-4);ink(c,IRON,a-2,top+2,5,v-top-7);
  ink(c,EDGE,a-1,top+3,1,v-top-8);
  stroke(c,DARK,a,v-12,u+10,v-5,4);stroke(c,IRON,a,v-12,u+10,v-5,2);
  ink(c,DARK,a-3,top,u-a+9,6);ink(c,IRON,a-2,top+1,u-a+7,4);bolt(c,a,top+3);bolt(c,u+3,top+3);
  ink(c,DARK,u-2,top+6,5,26);ink(c,BRASS,u-1,top+7,3,24);
  for(let q=top+8;q<top+30;q+=6){ink(c,EDGE,u-2,q,5,2);ink(c,DARK,u,q+2,1,2);}
  ink(c,DARK,u-5,top+30,11,11);ink(c,BRASS,u-4,top+31,9,9);
  ink(c,DARK,u-2,top+33,5,5);ink(c,PALE,u-3,top+31,7,1);
  // A dull woven cuff is a distinct grip (no color-only code).
  ink(c,WOOD,u-7,top+29,14,3);ink(c,EDGE,u-6,top+29,12,1);
}
/** Only native raw hole edges get bolts. The retracting floor is a
 * dynamic platform, so never bake a board or support across it. A
 * visibly lower, solid landing catches and leads back to the sides. */
function catchTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h,f]=L.platform,[cl,ch,b]=L.catch;
  if(l!==cl||h!==ch||b<=f)return;
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='.'||at(r,x,b)!=='#')return;
    for(let y=f+1;y<b;y++)if(at(r,x,y)!=='.')return;
  }
  if(at(r,l-1,f)!=='#'||at(r,h+1,f)!=='#')return;
  const a=px(l),z=px(h+1),v=px(f),bottom=px(b);
  for(const [u,d] of [[a,-1],[z,1]] as const){
    const x=u+(d<0?-5:0);
    ink(c,DARK,x,v,5,bottom-v);ink(c,IRON,x+1,v+1,3,bottom-v-2);
    ink(c,EDGE,x+2,v+2,1,bottom-v-4);
    for(let y=v+7;y<bottom-4;y+=14)bolt(c,x+2,y);
    ink(c,DARK,u+(d<0?-9:0),v-4,9,4);ink(c,BRASS,u+(d<0?-8:1),v-3,7,2);
  }
  // Masonry spill mat is at the true catch floor only, visibly below
  // the opening. Its narrow edge does not look like a second platform.
  wear(c,r,l,h,b,true);
  for(let x=l;x<=h;x++){
    ink(c,DARK,px(x)+3,bottom-5,10,3);ink(c,IRON,px(x)+4,bottom-4,8,2);
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  // A quiet dry above-ground passage remains independent of combat.
  mineral(c,r,14,11);restRack(c,r,36,11);mineral(c,r,54,11,17);restRack(c,r,73,11);
  wear(c,r,7,88,11);
  for(const f of L.shaft.treads)tread(c,r,L.shaft.span[0],L.shaft.span[1],f);
  // Refuge is intentionally narrower, with real chain and floor;
  // no danger cue before the voluntary activation.
  wear(c,r,L.arena[0],L.arena[1],L.arena[2]);
  cancelChain(c,r);lampRail(c,r);catchTrim(c,r);
}
function chainTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=L.chain,u=px(x),v=px(b+1);
  if(at(r,x,t-1)==='#'&&at(r,x,t)==='.'&&ground(r,x-1,x,b+1,2)){
    ink(c,DARK,u,px(t),16,6);ink(c,IRON,u+1,px(t)+1,14,4);bolt(c,u+9,px(t)+3);
    ink(c,DARK,u+1,v-4,14,4);ink(c,IRON,u+2,v-3,12,3);ink(c,EDGE,u+3,v-3,10);
  }
}
function sumpTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=L.sump,u=px(x),v=px(b+1);
  if(at(r,x,t-1)==='#'&&at(r,x,t)==='.'&&ground(r,x,x+1,b+1,2)){
    ink(c,DARK,u,px(t),16,6);ink(c,IRON,u+1,px(t)+1,14,4);bolt(c,u+6,px(t)+3);
    ink(c,DARK,u+1,v-4,14,4);ink(c,IRON,u+2,v-3,12,3);ink(c,EDGE,u+3,v-3,10);
    wear(c,r,x+1,5,b+1,true);
  }
  // No marks in old wet cells x>=8. The new dry approach step, if
  // actually built, may carry just a grounded iron boot.
  if(ground(r,6,7,8,2))wear(c,r,6,7,8,true);
}
/** Strict reciprocal and independent sources. Old native painters
 * remain identical prefixes, and adjacent preview has no live state. */
export function fannWavesArchitecture(room:RoomDef,waves:RoomDef|undefined,neighbors:{chain?:RoomDef;sump?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredFannWaves(room),sourceC=isAuthoredFannChain(room),sourceS=isAuthoredFannSump(room);
  const linkedC=fannWavesLinked(local?room:waves,sourceC?room:neighbors.chain,'chain');
  const linkedS=fannWavesLinked(local?room:waves,sourceS?room:neighbors.sump,'sump');
  if(!(local&&(linkedC||linkedS)||sourceC&&linkedC||sourceS&&linkedS))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(sourceC)chainTrim(c,room);else sumpTrim(c,room);c.restore();
  };
}
