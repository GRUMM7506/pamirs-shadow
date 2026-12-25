import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {FANN_PAPER_LAYOUT as L,isAuthoredFannPaper} from '../world/paper-route';
import {paperLinked} from '../story/expedition-paper-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Painter=(c:C,lights:SceneGlow[])=>void;
const DARK='#302a3c', STONE='#55495e', IRON='#73697b', MICA='#9c929e', WOOD='#765c50', BRASS='#b28b65', OCHRE='#c9a982';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
  for(let x=a;x<=b;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;
  }return true;
}
function bolt(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,BRASS,x-1,y-1,3,3);ink(c,OCHRE,x,y-1,1);
}
function foot(c:C,x:number,v:number):void{
  ink(c,DARK,x-7,v-4,15,4);ink(c,IRON,x-6,v-3,13,3);ink(c,MICA,x-5,v-3,11);
}
function post(c:C,x:number,y:number,v:number):void{
  if(v-y<7)return;
  ink(c,DARK,x-4,y,9,v-y);ink(c,WOOD,x-3,y+1,7,v-y-3);
  ink(c,BRASS,x-2,y+3,1,v-y-6);
  for(let j=y+11;j<v-6;j+=15){ink(c,DARK,x-5,j,11,4);bolt(c,x,j+1);}
  foot(c,x,v);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  for(const [x,d] of [[a,-1],[b,1]] as const){
    const u=px(x+(d>0?1:0)),v=px(f);
    if(at(r,x+d,f)==='#'&&at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.'){
      stroke(c,DARK,u,v+23,u-d*15,v+5,4);stroke(c,IRON,u,v+22,u-d*15,v+6,2);
      stroke(c,MICA,u,v+22,u-d*15,v+6);bolt(c,u-d*4,v+7);
    }else{
      let j=f+1;while(j<=f+4&&at(r,x,j)==='.')j++;
      if(j<=f+4&&at(r,x,j)==='#')post(c,px(x+.5),v+4,px(j));
    }
  }
}
function runs(c:C,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
  for(const f of fs)for(let x=a;x<=b;){
    if(at(r,x,f)!=='='){x++;continue;}const l=x;
    while(x<=b&&at(r,x,f)==='=')x++;
    tread(c,r,l,x-1,f);
  }
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,212)>.51){
    const u=px(x),v=px(f);ink(c,DARK,u+1,v-2,14,2);ink(c,STONE,u+3,v-2,10);
    if(hash2(x,f,19)>.8)ink(c,MICA,u+6,v-3,3);
  }
}
/** Literal local lamp stand; pivot at actual x24.5/y9.5, no
 * personal Light or luminous geometry baked into cache. */
function lampStand(c:C,r:RoomDef):void{
  const [tx,ty]=L.lamp,f=ty+1;
  if(!dry(r,tx-1,tx+1,f,2))return;
  const x=px(tx+.5),v=px(f),y=px(L.beamSource[1]+.5);
  post(c,x,y,v);
  for(const d of [-1,1]){
    stroke(c,DARK,x,y+10,x+d*10,v-4,4);
    stroke(c,IRON,x,y+10,x+d*10,v-4,2);
    foot(c,x+d*10,v);
  }
  ink(c,DARK,x-7,y+6,15,5);ink(c,BRASS,x-6,y+7,13,3);
}
/** Real seam support rock face x35. Dynamic seam plaque appears
 * at actual receiver center; this mount stays tight to stone and
 * doesn't fake an overhead ceiling beyond the actual wall. */
function seamMount(c:C,r:RoomDef):void{
  const [x,t,,b]=L.seamSupport;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='#'||at(r,x-1,y)!=='.')return;
  const u=px(x),top=px(t),end=px(b+1);
  ink(c,DARK,u-5,top,5,end-top);ink(c,IRON,u-4,top+1,3,end-top-2);
  ink(c,MICA,u-3,top+3,1,end-top-6);
  for(let y=top+9;y<end-3;y+=15)bolt(c,u-3,y);
}
/** Actual dry desk and lower bolt stand: compact timber knees
 * meet genuine hard floor, live plate/paper is drawn separately. */
function desk(c:C,r:RoomDef,tx:number,f:number,kind:'page'|'latch'):void{
  if(!dry(r,tx-2,tx+2,f,3))return;
  const x=px(tx+.5),v=px(f),y=v-(kind==='page'?16:10);
  for(const d of [-1,1]){
    post(c,x+d*16,y,v);
    stroke(c,DARK,x+d*16,v-4,x+d*4,y,4);
    stroke(c,WOOD,x+d*16,v-4,x+d*4,y,2);
  }
  ink(c,DARK,x-23,y-2,47,5);ink(c,WOOD,x-22,y-1,45,3);
  ink(c,BRASS,x-21,y-1,43,1);
}
/** Small shelf of backed stone and restoration tools, not another
 * article of evidence. Sparse meaningful objects at a real floor. */
function tray(c:C,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-1,tx+1,f,2))return;
  const x=px(tx+.5),v=px(f);
  for(const d of [-1,1])post(c,x+d*11,v-17,v);
  ink(c,DARK,x-16,v-19,33,4);ink(c,WOOD,x-15,v-18,31,2);
  for(const [d,h] of [[-7,5],[5,8]] as const){
    ink(c,DARK,x+d-4,v-19-h,9,h);ink(c,STONE,x+d-3,v-18-h,7,h-1);
    ink(c,MICA,x+d-2,v-18-h,4,1);
  }
}
/** Mica slivers are fixed to genuine hard floor, never floating
 * pseudo pickups or a decorative route to an unopened room. */
function stoneGrain(c:C,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,312)>.86){
    const u=px(x+.5),v=px(f);
    for(const [dx,h] of [[-4,6],[0,10],[4,5]] as const){
      stroke(c,DARK,u+dx,v-1,u+dx+1,v-h,4);stroke(c,STONE,u+dx,v-2,u+dx+1,v-h,2);
      ink(c,MICA,u+dx+1,v-h,1,2);
    }
  }
}
function side(c:C,r:RoomDef,face:readonly[number,number,number],d:1|-1):void{
  const [x,t,b]=face;
  if(!dry(r,x,x,b+1)||at(r,x,t-1)!=='#')return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.'||at(r,x+d,y)!=='.')return;
  const u=px(x+(d<0?1:0)),v=px(t),l=d>0?u:u-24;
  ink(c,DARK,l,v-2,24,6);ink(c,IRON,l+1,v-1,22,4);ink(c,MICA,l+2,v-1,20);
  bolt(c,l+6,v+1);bolt(c,l+17,v+1);
}
function hatch(c:C,r:RoomDef,a:number,b:number,y:number,d:1|-1):void{
  if(r.rows[y]?.slice(a,b+1)!=='.'.repeat(b-a+1))return;
  const v=px(y+(d<0?1:0));
  for(const [x,k] of [[a,-1],[b,1]] as const){
    if(at(r,x+k,y)!=='#')continue;
    const u=px(x+(k>0?1:0)),z=u+(k>0?-5:0);
    ink(c,DARK,z,v+(d<0?-7:0),5,7);ink(c,IRON,z+1,v+(d<0?-6:1),3,4);bolt(c,u-k*2,v+d*3);
  }
}
function native(c:C,r:RoomDef):void{
  runs(c,r,L.shaft[0],L.shaft[1],L.shaftTreads);
  lampStand(c,r);seamMount(c,r);
  desk(c,r,L.page[0],L.page[1]+1,'page');desk(c,r,L.latch[0],L.latch[1]+1,'latch');
  tray(c,r,8,29);
  wear(c,r,4,58,11);wear(c,r,4,25,29);
  stoneGrain(c,r,4,10,11);stoneGrain(c,r,4,6,29);stoneGrain(c,r,53,58,11);
  side(c,r,L.east,-1);hatch(c,r,L.bottom[0],L.bottom[1],L.bottom[2],-1);
}
function caveSide(c:C,r:RoomDef):void{
  hatch(c,r,L.cave[0],L.cave[1],L.cave[2],1);
  runs(c,r,L.cave[0],L.cave[1],L.caveTreads);
}
function ledgerSide(c:C,r:RoomDef):void{
  side(c,r,L.ledger,1);
  wear(c,r,1,L.ledgerShelf[1],L.ledgerShelf[2]);
}
export function fannPaperArchitecture(room:RoomDef,paper:RoomDef|undefined,cave:RoomDef|undefined,ledger:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredFannPaper(room),oldC=room.id==='k_entry',oldL=room.id==='h_open_ledger';
  const c=paperLinked(local?room:paper,oldC?room:cave,'cave'),l=paperLinked(local?room:paper,oldL?room:ledger,'ledger');
  if(local?!c&&!l:oldC?!c:oldL?!l:true)return base;
  return(ctx,lights)=>{
    if(!local)base?.(ctx,lights);
    ctx.save();if(local)native(ctx,room);else if(oldC)caveSide(ctx,room);else ledgerSide(ctx,room);ctx.restore();
  };
}
