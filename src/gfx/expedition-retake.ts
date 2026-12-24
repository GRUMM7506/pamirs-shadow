import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {retakeLinked} from '../story/expedition-retake-route';
import {RETAKE_LAYOUT as R,isAuthoredRetake} from '../world/retake-route';
import {isAuthoredChalk} from '../world/chalk-route';
import {isAuthoredUnderStage} from '../world/under-stage-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
type Neighbors={chalk?:RoomDef;stage?:RoomDef};
const DARK='#302831', WOOD='#51454e', EDGE='#79666f', STONE='#69616c';
const RUST='#90656a', CLOTH='#543f49', COPPER='#98796c';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,n=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,x:number,f:number):void{
  ink(c,DARK,x-7,f-4,15,4);ink(c,STONE,x-6,f-4,13,3);
  ink(c,EDGE,x-4,f-3,9);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<9)return;
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+2,7,v-y-6);
  ink(c,EDGE,u-2,y+3,1,v-y-8);
  for(let h=y+13;h<v-8;h+=15){
    ink(c,DARK,u-3,h,7,2);
    ink(c,COPPER,u-2,h+1,2,1);
  }
  foot(c,u,v);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f)||(!all&&hash2(x,f,177)<.72))continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,STONE,u+3,v-2,10);
    if(hash2(x,f,78)>.63)ink(c,EDGE,u+5,v-3,5);
  }
}
function rail(c:CanvasRenderingContext2D,x:number,y:number,w:number):void{
  ink(c,DARK,x,y,w,7);ink(c,WOOD,x+1,y+1,w-2,5);ink(c,EDGE,x+2,y+1,w-4,1);
  for(let i=4;i<w-4;i+=5)if(hash2(x,i,177)>.55)ink(c,STONE,x+i,y+3,3);
}
function curtain(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,depth=35):void{
  if(!ground(r,l,h,f,4))return;
  const a=px(l+.5),b=px(h+.5),v=px(f),y=v-55;
  post(c,a,y,v);post(c,b,y,v);
  rail(c,a-6,y-2,b-a+13);
  for(const [x,d] of [[a,1],[b,-1]] as const){
    stroke(c,DARK,x,y+26,x+d*22,y+3,4);
    stroke(c,EDGE,x,y+25,x+d*22,y+3,1);
  }
  const lo=a+8,hi=b-8;
  for(let x=lo;x<hi;x++){
    const n=x-lo,k=(x-lo)/(hi-lo),fold=Math.sin(n*.34);
    const len=Math.max(3,Math.round(depth*(1-k*.7)+Math.sin(n*.081)*6+hash2(x,177,3)*4));
    ink(c,fold>.55?RUST:fold>-.3?CLOTH:'#44343e',x,y+8,1,len);
    if(fold>.8)ink(c,'#75515a',x,y+8,1,Math.max(1,len-4));
    if(hash2(x,177,7)>.64)ink(c,EDGE,x,y+8+len,1,2);
  }
  for(let x=lo;x<hi;x+=10){ink(c,WOOD,x,y+4,4,4);ink(c,COPPER,x+1,y+5,2,2);}
}
/** A set marker has the same three old scratches as the empty Frame,
 * but the first view is broken. No image or historical identity is baked. */
function brokenProp(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,4))return;
  const u=px(x+.5),v=px(f),a=u-30,b=u+30,y=v-45;
  post(c,a+5,y,v);post(c,b-5,y+17,v);
  rail(c,a-2,y,b-a-16);
  rail(c,a,v-15,b-a+1);
  stroke(c,WOOD,b-5,y+14,b-14,y+3,4);
  stroke(c,EDGE,b-5,y+14,b-14,y+3,1);
  for(let i=0;i<3;i++)ink(c,COPPER,b-9,y+21+i*6,2,2);
  // Frayed corner fabric attached to real rail, blank opening beneath.
  for(let z=a+10;z<a+23;z++){
    const h=10+Math.floor(hash2(z,177,17)*7);
    ink(c,z%3?CLOTH:RUST,z,y+7,1,h);
    if(hash2(z,177,4)>.65)ink(c,EDGE,z,y+7+h,1,2);
  }
}
/** The lower actual reveal surface is blank, matte and supported. The
 * live silhouette/first-dub pose belongs entirely to the runtime actor. */
function lowerSlate(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  // Both legs bear on the real hard x−1…x+2 landing. The small left
  // heel may overhang the existing outer tile, including the supported
  // one-way hatch rim when the later Waves passage physically exists.
  if(!ground(r,x-1,x+2,f,4)||!['#','='].includes(at(r,x-2,f)??''))return;
  for(let y=f-4;y<f;y++)if(at(r,x-2,y)!=='.')return;
  const u=px(x+.5),v=px(f),a=u-25,b=u+25,y=v-49;
  post(c,a+4,y+3,v);post(c,b-4,y+3,v);
  ink(c,DARK,a,y,51,44);
  ink(c,WOOD,a+2,y+2,47,40);
  ink(c,'#3e363f',a+5,y+5,41,37);
  ink(c,EDGE,a+2,y+2,47,2);
  ink(c,EDGE,a+3,y+5,1,34);
  ink(c,STONE,b-3,y+7,1,31);
  for(let j=0;j<3;j++)ink(c,COPPER,b-4,y+13+j*8,2,2);
  ink(c,RUST,a+4,y+2,6,2);ink(c,COPPER,b-9,y+3,3,2);
  // Lower matte rail does not cut the live pose's center above the foot.
  ink(c,DARK,a+4,v-7,43,2);
}
/** Woven safety net occupies the exact existing one-way collision at f14.
 * Both physical side cheeks and dry hard catch below are required. */
function safetyNet(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h,f]=R.gap,base=R.gapFloor;
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1)||!ground(r,l,h,base)||
    at(r,l-1,f)!=='#'||at(r,h+1,f)!=='#'||r.rows[f+1]?.slice(l,h+1)!=='.'.repeat(h-l+1))return;
  const a=px(l),b=px(h+1),v=px(f),y=v+10;
  for(const [x,d] of [[a,1],[b,-1]] as const){
    ink(c,DARK,x+(d<0?-5:0),v+4,5,13);
    ink(c,COPPER,x+(d<0?-4:1),v+6,3,3);
    stroke(c,DARK,x,y+4,x+d*15,y+15,3);
    stroke(c,EDGE,x,y+4,x+d*15,y+15,1);
  }
  // Actual foreground platform trim hides the first few pixels; the
  // diagonally woven sling remains readable below without a fake ledge.
  for(let i=0;i<=b-a;i+=8){
    const x=a+i,n=Math.min(i,b-a-i),sag=Math.round(5*Math.sin(i*Math.PI/(b-a)));
    const lo=y+2,hi=y+11+sag;
    stroke(c,DARK,x,lo,x,hi,2);
    if(n>=8){stroke(c,EDGE,x-7,lo+2,x,hi);stroke(c,EDGE,x+7,lo+2,x,hi);}
    if(i>=8)stroke(c,RUST,x-8,hi-1,x,hi,1);
  }
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,d:number,f:number):boolean{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return false;
  const u=px(x+(d>0?1:0)),v=px(f),long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.';
  stroke(c,DARK,u+d*2,v+(long?28:16),u-d*16,v+10,4);
  stroke(c,EDGE,u,v+(long?27:15),u-d*16,v+10,2);
  if(long)ink(c,COPPER,u-d*5,v+24,3,2);
  return true;
}
function bed(r:RoomDef,x:number,f:number):number{
  for(let y=f+1;y<=f+4;y++){
    if(at(r,x,y)==='#')return y;
    if(at(r,x,y)!=='.')break;
  }
  return 0;
}
function backed(r:RoomDef,l:number,h:number,f:number,depth=0):boolean{
  if(depth>5||r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return false;
  if(at(r,l-1,f)==='#'||at(r,h+1,f)==='#')return true;
  for(const x of [l,h]){
    if(bed(r,x,f))return true;
    let roof=f-1;
    while(roof>0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof<=5&&(at(r,x,roof)==='#'||backed(r,l,h,roof,depth+1)))return true;
  }
  return false;
}
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(cheek(c,r,x,d,f))continue;
    const u=px(x+.5),v=px(f)+4,b=bed(r,x,f);
    if(b){post(c,u,v,px(b));continue;}
    let roof=f-1;
    while(roof>0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof>5||at(r,x,roof)!=='#'&&!backed(r,l,h,roof))continue;
    const y=px(roof)+5;
    if(v>y){ink(c,DARK,u-2,y,5,v-y);ink(c,EDGE,u,y,1,v-y);ink(c,COPPER,u-3,v-1,7,2);}
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const s of [R.entry,R.westShaft,R.rightShaft,R.lowerShaft]){
    const [a,b]=s.span;for(const f of s.treads)tread(c,r,a,b,f);
  }
  gravel(c,r,13,27,11);gravel(c,r,28,36,13);gravel(c,r,37,110,11);
  gravel(c,r,1,16,28);gravel(c,r,94,110,29);gravel(c,r,94,115,47);
  curtain(c,r,19,25,11,23);brokenProp(c,r,43,11);curtain(c,r,76,84,11,30);
  safetyNet(c,r);tread(c,r,R.gap[0],R.gap[1],R.gap[2]);
  gravel(c,r,R.gap[0],R.gap[1],R.gapFloor,true);
  lowerSlate(c,r,R.view[0],R.view[1]+1);
}
/** Static route-only architecture; both neighbors retain their genuine
 * old painters and the boss's old lane stays outside the new drapery. */
export function retakeArchitecture(room:RoomDef,retakeRoom:RoomDef|undefined,neighbors:Neighbors,base?:Painter):Painter|undefined{
  const local=isAuthoredRetake(room),retake=local?room:retakeRoom;
  const chalk=isAuthoredChalk(room)?room:neighbors.chalk;
  const stage=isAuthoredUnderStage(room)?room:neighbors.stage;
  const west=retakeLinked(retake,chalk,'chalk'),north=retakeLinked(retake,stage,'stage');
  const c=west&&room===chalk,s=north&&room===stage;
  if((local&&!west&&!north)||(!local&&!c&&!s))return base;
  return(ctx,lights)=>{
    if(!local)base?.(ctx,lights);
    ctx.save();
    if(local)native(ctx,room);
    if(c){gravel(ctx,room,71,88,11,true);curtain(ctx,room,78,84,11,23);}
    if(s){
      // All extra Stage marks lie strictly beyond the old fight lane,
      // behind the real stone gate at x89.
      curtain(ctx,room,92,99,15,41);
      gravel(ctx,room,90,110,15);
      const [a,b]=R.stage;for(const f of R.stageTreads)tread(ctx,room,a,b,f);
    }
    ctx.restore();
  };
}
