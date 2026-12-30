import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {FANN_CHAIN_LAYOUT as L,isAuthoredFannChain} from '../world/fann-chain';
import {isAuthoredFannBucket} from '../world/fann-bucket';
import {chainLinked} from '../story/expedition-fann-chain-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#302838', IRON='#524a5c', EDGE='#8c7e92', COPPER='#a98970',
  PALE='#c7ae97', WOOD='#6a515b';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,x:number,h:number,f:number,head=2):boolean{
  for(let q=x;q<=h;q++){
    if(at(r,q,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,q,y)!=='.')return false;
  }
  return true;
}
function bolt(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,COPPER,x-1,y-1,3,2);ink(c,PALE,x,y-1,1);
}
function foot(c:CanvasRenderingContext2D,x:number,v:number):void{
  ink(c,DARK,x-7,v-4,15,4);ink(c,IRON,x-6,v-3,13,3);ink(c,EDGE,x-5,v-3,11);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)&&hash2(x,f,184)>.54){
    const a=px(x),v=px(f);ink(c,DARK,a+2,v-2,12,2);ink(c,IRON,a+3,v-2,10);
  }
}
/** Native stairs are supported by their true stone wall, or by a real
 * footing directly underneath. Never add a second apparent route. */
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=px(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=px(x+(d===1?1:0));
    if(at(r,x+d,f)==='#'){
      const deeper=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.',b=v+(deeper?24:12);
      ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);
      stroke(c,DARK,u+d,b,u-d*18,v+5,4);stroke(c,WOOD,u+d,b,u-d*18,v+5,2);
      stroke(c,EDGE,u,b-1,u-d*18,v+5);bolt(c,u-d*4,v+7);
    }else{
      let b=f+1;while(b<=f+4&&at(r,x,b)==='.')b++;
      if(b>f+4||at(r,x,b)!=='#')continue;
      const z=px(x+.5),bottom=px(b);
      ink(c,DARK,z-3,v+4,7,bottom-v-4);ink(c,IRON,z-2,v+5,5,bottom-v-8);
      ink(c,EDGE,z-1,v+5,1,bottom-v-8);foot(c,z,bottom);
    }
  }
}
/** Hinged lip at the two real intentional-drop mouths. The diagonal
 * route is blocked by hard floor; these edge plates outline the actual
 * openable timber, not a fabricated exit through neighboring stone. */
function dropLip(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1)||at(r,l-1,f)!=='#'||at(r,h+1,f)!=='#')return;
  const a=px(l),b=px(h+1),v=px(f);
  for(const [u,d] of [[a,1],[b,-1]] as const){
    ink(c,DARK,u+(d<0?-8:0),v-3,8,6);ink(c,COPPER,u+(d<0?-7:1),v-2,6,2);
    bolt(c,u+d*4,v+1);
  }
}
function mineral(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const [dx,w,h] of [[-7,7,13],[0,11,25],[9,8,17]] as const){
    for(let y=0;y<h;y++){
      const a=Math.floor((h-y)*w/(2*h));
      ink(c,y<h/2?'#4d435a':'#655573',u+dx-a,v-1-y,2*a+1);
      if(y>3&&a>1)ink(c,'#93839c',u+dx-1,v-1-y,1);
    }
    ink(c,IRON,u+dx-w/2,v-2,w,2);
  }
}
function toolRests(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1]){
    ink(c,DARK,u+d*15-2,v-29,5,29);ink(c,WOOD,u+d*15-1,v-28,3,25);foot(c,u+d*15,v);
  }
  ink(c,IRON,u-17,v-27,35,4);ink(c,EDGE,u-16,v-27,33);
  for(const [dx,w,h] of [[-9,9,14],[4,7,19]] as const){
    stroke(c,WOOD,u+dx,v-25,u+dx+2,v-25+h,2);
    ink(c,DARK,u+dx-w/2,v-27,w,5);ink(c,IRON,u+dx-w/2+1,v-26,w-2,3);
  }
}
/** A second landing has a low wooden parts bin on genuine stone,
 * visually different from the higher hanging tools. No checkpoint or
 * supply reward is depicted. */
function partsBin(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1])foot(c,u+d*12,v);
  ink(c,DARK,u-19,v-19,39,15);ink(c,WOOD,u-17,v-17,35,11);
  ink(c,IRON,u-18,v-18,37,3);ink(c,EDGE,u-17,v-18,35);
  for(const d of [-1,1]){ink(c,DARK,u+d*12-2,v-17,5,12);ink(c,IRON,u+d*12-1,v-16,3,10);bolt(c,u+d*12,v-11);}
  for(const dx of [-5,3]){ink(c,DARK,u+dx-3,v-20,7,4);ink(c,COPPER,u+dx-2,v-19,5,2);}
}
function bank(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,d:-1|1):void{
  if(!ground(r,x,x,f,1)||at(r,x+d,f-1)!=='~')return;
  const u=px(x+(d===1?1:0)),v=px(f),a=u+(d===1?-14:0);
  ink(c,DARK,a,v-3,14,3);ink(c,IRON,a+1,v-3,12,2);ink(c,EDGE,a+2,v-3,10);
  bolt(c,a+6,v-2);
}
function drum(c:CanvasRenderingContext2D,u:number,v:number,r:number):void{
  for(let y=-r;y<=r;y++){
    const w=Math.floor(Math.sqrt(r*r-y*y));
    ink(c,DARK,u-w,v+y,2*w+1);
    if(w>=3)ink(c,IRON,u-w+1,v+y,2*w-1);
    const ri=r-5;if(Math.abs(y)<=ri){const wi=Math.floor(Math.sqrt(ri*ri-y*y));ink(c,WOOD,u-wi,v+y,2*wi+1);}
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=Math.round(u+Math.cos(a)*(r-1)),y=Math.round(v+Math.sin(a)*(r-1));
    ink(c,DARK,x-1,y-1,3,3);ink(c,EDGE,x,y,1,1);
  }
  ink(c,DARK,u-3,v-3,7,7);ink(c,COPPER,u-2,v-2,5,5);ink(c,PALE,u-1,v-2,3);
}
/** Ceiling-restrained guide. The whole real floor and dry/wet row
 * must exist. Narrow iron track is higher than the hero's head, not
 * a broad surface that suggests a new jump. The cable returns to the
 * winch in a grounded low conduit, along the actual floor. */
function guide(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [wx,wy]=L.wet,[dx,dy]=L.dry,[cx,cy]=L.control,f=cy+1;
  const [dl,dt,dh,db]=L.damp;
  if(wy!==dy||dy!==cy||!ground(r,cx-1,cx+1,f,3)||!ground(r,dx-1,dx+2,f,2))return;
  if(dt!==wy||db!==dy||wx<dl||wx>dh||at(r,wx,wy)!=='~')return;
  const a=wx-1,b=dx+3,roof=53,y=px(wy+.5),railY=y-43;
  for(let q=cx;q<=b;q++)if(at(r,q,f)!=='#')return;
  for(let q=a;q<=b;q++){
    if(at(r,q,roof)!=='#')return;
    for(let j=roof+1;j<wy;j++)if(at(r,q,j)!=='.')return;
  }
  for(let q=dl;q<=dh;q++)if(at(r,q,wy)!=='~')return;
  const u=px(cx+.5),p=px(a+.5),right=px(b+.5),end=px(dx+.5),v=px(f),top=px(roof+1);
  // Low conduit rests on floor. It joins the pedestal and the first
  // genuine overhead bearing. No line crosses unsupported empty cells.
  ink(c,DARK,u+7,v-4,p-u-5,4);ink(c,IRON,u+8,v-3,p-u-7,2);
  for(let x=u+19;x<p-8;x+=17)ink(c,EDGE,x,v-3,2,2);
  ink(c,DARK,p-4,railY,9,v-railY);ink(c,IRON,p-2,railY+3,5,v-railY-5);
  ink(c,EDGE,p-1,railY+4,1,v-railY-8);foot(c,p,v);
  // Two distinct suspension shoes actually bolt into overhead stone.
  for(const z of [p,right]){
    ink(c,DARK,z-9,top,19,7);ink(c,IRON,z-8,top+1,17,5);bolt(c,z-5,top+4);bolt(c,z+5,top+4);
    ink(c,DARK,z-4,top+7,9,railY-top-6);ink(c,IRON,z-2,top+7,5,railY-top-7);
    ink(c,EDGE,z-1,top+8,1,railY-top-8);
    ink(c,DARK,z-7,railY-7,15,13);ink(c,IRON,z-6,railY-6,13,11);bolt(c,z,railY-3);
  }
  ink(c,DARK,p,railY-3,right-p,6);ink(c,IRON,p+1,railY-2,right-p-2,3);ink(c,EDGE,p+2,railY-2,right-p-4);
  for(let x=p+11;x<right-8;x+=17)ink(c,DARK,x,railY,3,2);
  drum(c,right,railY,9);
  // Empty docking saddle, directly affixed to the guide. This does
  // not disclose the engraved link; the moving actor owns it.
  ink(c,DARK,end-10,railY-7,21,3);ink(c,COPPER,end-8,railY-6,17);
  for(const d of [-1,1]){ink(c,DARK,end+d*9-2,railY-4,5,8);ink(c,IRON,end+d*9-1,railY-3,3,6);}
  // Floor-mounted geared winch, recognisable handle and shaft.
  for(const d of [-1,1]){
    foot(c,u+d*13,v);stroke(c,DARK,u+d*13,v-4,u+d*7,v-23,5);
    stroke(c,IRON,u+d*13,v-5,u+d*7,v-22,3);
  }
  ink(c,DARK,u-17,v-7,35,4);ink(c,IRON,u-16,v-6,33,2);
  drum(c,u,v-22,14);
  // A narrow pressure/position column on the foot is the visible
  // local gauge while the load itself travels beyond the screen.
  ink(c,DARK,u+22,v-35,9,31);ink(c,IRON,u+23,v-34,7,29);
  ink(c,DARK,u+25,v-32,3,22);ink(c,EDGE,u+27,v-33,2,1);
  foot(c,u+26,v);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  // Upper passage leads directly to the real descent; neither the
  // staircase nor the future lower east face is advertised by arrows.
  mineral(c,r,32,11);toolRests(c,r,43,11);wear(c,r,25,58,11);
  for(const [l,h,f] of L.shaft.treads){
    tread(c,r,l,h,f);
    if(L.landings.some(([, ,floor])=>floor===f))dropLip(c,r,l,h,f);
  }
  for(const [i,[l,h,f]] of L.landings.entries()){
    wear(c,r,l,h,f);
    if(i===0)toolRests(c,r,Math.floor((l+h)/2),f);
    else partsBin(c,r,Math.floor((l+h)/2),f);
  }
  const [dl,,dh]=L.damp,f=L.lowerFloor;
  bank(c,r,dl-1,f,1);bank(c,r,dh+1,f,-1);
  wear(c,r,8,dl-1,f);wear(c,r,dh+1,58,f);
  mineral(c,r,17,f);mineral(c,r,48,f);
  guide(c,r);
}
/** Only the genuinely added narrow Bucket collar receives these
 * marks; no upper stations, native buckets or old eastern mouth. */
function bucketTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=L.bucket,v=px(b+1),u=px(x);
  wear(c,r,x,x+5,b+1);
  if(at(r,x,t-1)==='#'&&at(r,x,t)==='.'&&ground(r,x,x+1,b+1,2)){
    ink(c,DARK,u,px(t),16,6);ink(c,IRON,u+1,px(t)+1,14,4);bolt(c,u+6,px(t)+3);
    ink(c,DARK,u+1,v-4,14,4);ink(c,IRON,u+2,v-3,12,3);ink(c,EDGE,u+3,v-3,10);
  }
}
/** Strict real linked faces only. The old painter is an unchanged
 * prefix, and no static named link or future path is disclosed. */
export function fannChainArchitecture(room:RoomDef,chain:RoomDef|undefined,bucket:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredFannChain(room),source=isAuthoredFannBucket(room);
  if((!local&&!source)||!chainLinked(local?room:chain,source?room:bucket))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();if(local)native(c,room);else bucketTrim(c,room);c.restore();
  };
}
