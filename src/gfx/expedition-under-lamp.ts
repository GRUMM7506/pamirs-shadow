import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {underLampLinked} from '../story/expedition-under-lamp-route';
import {isAuthoredUnderLamp,UNDER_LAMP_LAYOUT as L} from '../world/under-lamp-route';
import {isAuthoredUnderCut} from '../world/under-cut-route';
import {isAuthoredFrame} from '../world/frame-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#302831', WOOD='#51454e', EDGE='#79666f', STONE='#69616c';
const RUST='#90656a', COPPER='#98796c', CLOTH='#543f49', SCREEN='#403941', PALE='#ac9998';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,x:number,f:number):void{
  ink(c,DARK,x-7,f-4,15,4);ink(c,STONE,x-6,f-4,13,3);ink(c,EDGE,x-4,f-3,9);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+2,7,v-y-5);ink(c,EDGE,u-2,y+3,1,v-y-7);
  for(let h=y+13;h<v-8;h+=15){ink(c,DARK,u-3,h,7,2);ink(c,COPPER,u-2,h+1,2);}
  foot(c,u,v);
}
function rail(c:CanvasRenderingContext2D,x:number,y:number,w:number):void{
  if(w<6)return;
  ink(c,DARK,x,y,w,6);ink(c,WOOD,x+1,y+1,w-2,4);ink(c,EDGE,x+2,y+1,w-4);
  for(let i=4;i<w-4;i+=6)if(hash2(x,i,180)>.57)ink(c,STONE,x+i,y+3,3);
}
function reel(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-4,y-7,9,15);ink(c,DARK,x-7,y-4,15,9);
  ink(c,WOOD,x-3,y-6,7,13);ink(c,WOOD,x-6,y-3,13,7);
  ink(c,STONE,x-2,y-5,5,11);ink(c,EDGE,x-5,y-2,11,5);
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x,y,1,1);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f)||(!all&&hash2(x,f,180)<.73))continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,STONE,u+3,v-2,10);
    if(hash2(x,f,80)>.6)ink(c,EDGE,u+5,v-3,5);
  }
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,d:number,f:number):boolean{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return false;
  const u=px(x+(d>0?1:0)),v=px(f),long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.';
  stroke(c,DARK,u+d*2,v+(long?27:13),u-d*16,v+9,4);
  stroke(c,EDGE,u,v+(long?26:12),u-d*16,v+9,2);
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
/** Side-anchored switchback supports use one real bank and timber knee
 * rather than pretending another wide shaft spans every level. */
function switchback(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const side=at(r,l-1,f)==='#'?-1:at(r,h+1,f)==='#'?1:0;
  if(!side||h-l>7){tread(c,r,l,h,f);return;}
  const u=px(side<0?l:h+1),v=px(f),length=Math.min(47,(h-l+1)*TILE-5);
  // A bolted triangular knee descends into the real masonry beside
  // this particular ledge. Its second attachment point isn't floating.
  const deep=at(r,side<0?l-1:h+1,f+1)==='#',bottom=v+(deep?30:13);
  ink(c,DARK,u+(side<0?-3:0),v+4,3,bottom-v-2);
  stroke(c,DARK,u+side,bottom,u-side*length,v+4,4);
  stroke(c,WOOD,u+side,bottom,u-side*length,v+4,2);
  stroke(c,EDGE,u,bottom-1,u-side*length,v+4);
  ink(c,COPPER,u+(side<0?0:-2),v+7,3,3);
}
/** Native safety net, two real wall clips and a dry hard catch. The
 * weave occupies the actual f44 one-way platform, not the empty gap
 * three rows above it. */
function net(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h,f]=L.net,[,,floor]=L.catch;
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1)||!ground(r,l,h,floor)||
    at(r,l-1,f)!=='#'||at(r,h+1,f)!=='#'||r.rows[f+1]?.slice(l,h+1)!=='.'.repeat(h-l+1))return;
  const a=px(l),b=px(h+1),v=px(f),y=v+7;
  for(const [x,d] of [[a,1],[b,-1]] as const){
    ink(c,DARK,x+(d<0?-4:0),v+4,4,12);ink(c,COPPER,x+(d<0?-3:1),v+5,2,3);
    stroke(c,DARK,x,y+2,x+d*12,y+12,3);stroke(c,EDGE,x,y+2,x+d*12,y+12);
  }
  for(let i=0;i<=b-a;i+=8){
    const x=a+i,sag=Math.round(4*Math.sin(i*Math.PI/(b-a)));
    stroke(c,DARK,x,y,x,y+11+sag,2);
    if(i>=8)stroke(c,EDGE,x-7,y+2,x,y+10+sag);
    if(i<b-a)stroke(c,EDGE,x+7,y+2,x,y+10+sag);
    if(i>=8)stroke(c,RUST,x-8,y+10,x,y+11+sag);
  }
}
/** Rear baffle, rooted beyond both sides of the physical gap. Unlike
 * the moving light this is merely an empty mounting surface. No baked
 * window or earned letter lives in the scenery cache. */
function projectionWall(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [lo,,gapFloor]=L.gap,[,hi]=L.gap,lf=L.control[0]-3,rf=L.brake[0]+3,v=px(L.deck);
  if(!ground(r,lf-1,lf+1,L.deck,4)||!ground(r,rf-1,rf+1,L.deck,4))return;
  if(r.rows[gapFloor]?.slice(lo,hi+1)!=='.'.repeat(hi-lo+1))return;
  for(let x=lf;x<=rf;x++)for(let y=L.deck-4;y<L.deck;y++)if(at(r,x,y)!=='.')return;
  const a=px(lf+.5),b=px(rf+.5),top=v-66;
  post(c,a,top,v);post(c,b,top,v);
  stroke(c,DARK,a+2,v-6,a+12,v-20,3);stroke(c,EDGE,a+2,v-6,a+12,v-20);
  stroke(c,DARK,b-2,v-6,b-12,v-20,3);stroke(c,EDGE,b-2,v-6,b-12,v-20);
  rail(c,a-5,top,b-a+11);
  // Felt projection surface ends far above the actual floor. A thin
  // mounting rim is distinct from terrain, including the open gap.
  ink(c,WOOD,a+4,v-61,b-a-7,56);
  ink(c,SCREEN,a+8,v-61,b-a-15,54);
  for(let x=a+13;x<b-12;x+=12){
    ink(c,DARK,x,top+2,4,2);ink(c,COPPER,x+1,top+2,2,1);
  }
  for(const x of [a+2,b-4]){
    ink(c,COPPER,x,v-53,2,3);ink(c,STONE,x,v-14,2,3);
  }
}
function control(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.control,f=y+1;
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  foot(c,u-7,v);foot(c,u+7,v);
  ink(c,DARK,u-12,v-9,25,6);ink(c,WOOD,u-10,v-8,21,4);
  ink(c,EDGE,u-9,v-8,19,1);
  ink(c,COPPER,u-8,v-6,3,2);ink(c,RUST,u+5,v-6,3,2);
  ink(c,DARK,u-3,v-9,7,3);ink(c,COPPER,u-2,v-9,5);
}
function chalkStop(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.brake,f=y+1;
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  // Worn chalk stripe measures the actual dry stopping span. It does
  // not run over the aperture's separate physical gap.
  ink(c,DARK,u-14,v-3,29,3);ink(c,STONE,u-13,v-3,27,2);
  for(let q=-13;q<=13;q+=2){const d=hash2(q+16,180,13)>.65;
    ink(c,d?'#c6b3a2':PALE,u+q,v-(d?3:2),2,1);}
  ink(c,COPPER,u-14,v-5,2,2);ink(c,COPPER,u+13,v-5,2,2);
}
function bench(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,3))return;
  const u=px(x+.5),v=px(f),a=u-29,b=u+29;
  post(c,a+7,v-12,v);post(c,b-7,v-12,v);rail(c,a,v-14,b-a+1);
  for(const q of [-14,1,16])reel(c,u+q,v-22);
}
function lampMount(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-3,x+3,f,4))return;
  const u=px(x+.5),v=px(f),a=u-41,b=u+41,top=v-47;
  // Three visibly disconnected equipment parts share a rooted rear
  // cart. The capped lens aims across the empty wall, not at an exit.
  post(c,a+9,top+17,v);post(c,b-9,top+17,v);rail(c,a,v-20,b-a+1);
  stroke(c,DARK,a+10,v-7,b-10,v-17,3);stroke(c,WOOD,a+10,v-7,b-10,v-17);
  ink(c,DARK,u-17,top+9,46,19);ink(c,WOOD,u-15,top+11,42,15);
  ink(c,EDGE,u-14,top+11,40,2);
  ink(c,DARK,u+28,top+12,9,13);ink(c,COPPER,u+29,top+13,7,11);
  ink(c,DARK,u+35,top+14,7,9);ink(c,STONE,u+36,top+15,4,7);
  reel(c,u-10,top+6);
  ink(c,EDGE,u-15,top+23,32);ink(c,COPPER,u+4,top+14,3,2);
}
function curtain(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,4))return;
  const u=px(x+.5),v=px(f),a=u-31,b=u+31,top=v-54;
  post(c,a+4,top,v);post(c,b-4,top,v);rail(c,a,top,b-a+1);
  for(let q=a+7;q<b-7;q++){
    const n=q-a,fold=Math.sin(n*.38),len=17+Math.round(Math.sin(n*.12)*5+hash2(x,q,180)*6);
    ink(c,fold>.6?RUST:fold>-.4?CLOTH:'#44343d',q,top+6,1,len);
  }
  for(let q=a+8;q<b-8;q+=9)ink(c,COPPER,q,top+4,2,3);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h]=L.entry.span;
  for(const f of L.entry.treads)tread(c,r,l,h,f);
  for(const [a,b,f] of L.switchback.treads)switchback(c,r,a,b,f);
  net(c,r);
  projectionWall(c,r);
  control(c,r);chalkStop(c,r);
  // Different grounded fixtures punctuate the top passage and the
  // quiet lower corners. Equipment is not another button or clue.
  lampMount(c,r,62,11);bench(c,r,78,11);curtain(c,r,29,11);
  bench(c,r,27,41);curtain(c,r,67,41);
  gravel(c,r,8,88,11);gravel(c,r,8,72,41);
  gravel(c,r,L.catch[0],L.catch[1],L.catch[2],true);
}
/** Only either exact live reciprocal pair permits native art. The
 * already authored Cut/Frame painters run unchanged first; Hall's
 * letter is a separately guarded dynamic mark, never baked here. */
export function underLampArchitecture(room:RoomDef,lamp:RoomDef|undefined,
  neighbors:{cut?:RoomDef;frame?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredUnderLamp(room),sourceC=isAuthoredUnderCut(room),sourceF=isAuthoredFrame(room);
  const cut=underLampLinked(local?room:lamp,sourceC?room:neighbors.cut,'cut');
  const frame=underLampLinked(local?room:lamp,sourceF?room:neighbors.frame,'frame');
  if(!(local&&(cut||frame)||sourceC&&cut||sourceF&&frame))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else if(sourceC)gravel(c,room,1,3,11);
    else if(sourceF){
      const [a,b]=L.frame;tread(c,room,a,b,47);
    }
    c.restore();
  };
}
