import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {UNDER_NEGATIVE_LAYOUT as L,isAuthoredUnderNegative} from '../world/negative-route';
import {negativeLinked} from '../story/expedition-negative-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Painter=(c:C,lights:SceneGlow[])=>void;
const DARK='#291f32', WOOD='#66515d', IRON='#514655', EDGE='#a68b93', COPPER='#ad9178', CHALK='#c8b6a4';
const px=(v:number)=>Math.round(v*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function rivet(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,COPPER,x-1,y-1,3,2);ink(c,CHALK,x,y-1,1);
}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
  for(let x=a;x<=b;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;
  }return true;
}
function post(c:C,x:number,a:number,b:number):void{
  if(b-a<7)return;
  ink(c,DARK,x-4,a,9,b-a);ink(c,IRON,x-3,a+1,7,b-a-3);
  ink(c,EDGE,x-2,a+2,1,b-a-5);
  for(let y=a+9;y<b-8;y+=16){ink(c,DARK,x-5,y,11,4);rivet(c,x,y+1);}
  ink(c,DARK,x-7,b-4,15,4);ink(c,WOOD,x-6,b-3,13,2);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  for(const [x,d] of [[a,-1],[b,1]] as const){
    const u=px(x+(d>0?1:0)),v=px(f);
    if(at(r,x+d,f)==='#'&&at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.'){
      stroke(c,DARK,u,v+23,u-d*15,v+5,4);stroke(c,IRON,u,v+22,u-d*15,v+6,2);
      stroke(c,EDGE,u,v+22,u-d*15,v+6);rivet(c,u-d*4,v+7);
    }else{
      let y=f+1;while(y<=f+4&&at(r,x,y)==='.')y++;
      if(y<=f+4&&at(r,x,y)==='#')post(c,px(x+.5),v+4,px(y));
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
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,208)>.57){
    const u=px(x),v=px(f);ink(c,DARK,u+1,v-2,14,2);ink(c,WOOD,u+3,v-2,10);
  }
}
/** Old photographic square truly hung below the raw stone mounting
 * block. No glow/secret map. Its rotating shutter is the live actor. */
function mount(c:C,r:RoomDef):void{
  const [l,t,h,b]=L.square;
  for(let x=l;x<=h;x++)if(at(r,x,b)!=='#'||at(r,x,b+1)!=='.')return;
  const y=px(b+1),a=px(l),z=px(h+1);
  ink(c,DARK,a+1,y,z-a-2,5);ink(c,IRON,a+2,y+1,z-a-4,3);
  ink(c,EDGE,a+3,y+1,z-a-6);rivet(c,a+8,y+2);rivet(c,z-8,y+2);
  // Attached angled arms stay inside clear mounted aperture.
  if(at(r,h+1,b+1)==='.'&&at(r,h+1,b+2)==='.'){
    stroke(c,DARK,z-6,y+4,z+8,y+15,5);stroke(c,IRON,z-6,y+4,z+8,y+15,3);
    stroke(c,COPPER,z-6,y+4,z+8,y+15);rivet(c,z-3,y+5);
  }
  // Subtle vertical wear on the actual slab: not a numbered clue.
  for(const x of [a+6,z-9])ink(c,WOOD,x,px(t)+4,1,Math.max(0,y-px(t)-6));
}
/** A genuine dry catch basin on the real bank. One photographic
 * droplet from the support arm reaches this physical shallow tray;
 * it has no swim, refill, air, collision or ambient particle logic. */
function bowl(c:C,r:RoomDef):void{
  const [tx,ty]=L.drip,f=ty+1;
  if(!dry(r,tx,tx,f,3))return;
  const x=px(tx+.5),v=px(f),source=v-54;
  // Narrow nozzle connected to the bracket from real square.
  stroke(c,DARK,x,px(L.square[3]+1)+15,x,source-2,4);
  stroke(c,IRON,x,px(L.square[3]+1)+15,x,source-2,2);
  ink(c,EDGE,x-3,source-3,7,3);ink(c,DARK,x-1,source,3,1);
  // Seen in section: small lip, water plane, rounded vessel and foot.
  ink(c,DARK,x-13,v-10,27,3);ink(c,EDGE,x-12,v-9,25,1);
  ink(c,'#7b7286',x-11,v-8,23,1);
  ink(c,DARK,x-10,v-7,21,4);ink(c,IRON,x-8,v-7,17,3);
  ink(c,COPPER,x-7,v-5,15);ink(c,DARK,x-5,v-3,11,3);
  ink(c,WOOD,x-4,v-2,9,1);
}
/** Two real shore rollers, mounted only ON the dry stone bank.
 * Inactive film never spans the gap. No second false platform. */
function reel(c:C,r:RoomDef,x:number,f:number,side:1|-1):void{
  const u=px(x+(side===1?1:0)),v=px(f);
  if(at(r,x,f)!=='#'||at(r,x,f+1)!=='#'||at(r,x+side,f)!=='.')return;
  const a=side===1?u:u-10;
  ink(c,DARK,a,v+3,10,23);ink(c,IRON,a+1,v+4,8,21);
  ink(c,COPPER,a+2,v+6,6,2);ink(c,COPPER,a+2,v+21,6,2);
  for(const yy of [v+11,v+15,v+19])ink(c,'#856b86',a+2,yy,6,1);
  rivet(c,u-side*2,v+8);rivet(c,u-side*2,v+23);
}
/** Dry hard catch only. Its texture is grounded and separate
 * from the thin dynamic film support at f11. */
function catchBed(c:C,r:RoomDef):void{
  const [l,h,f]=L.catch;
  for(let x=l;x<=h;x++)if(dry(r,x,x,f)){
    const u=px(x),v=px(f);ink(c,DARK,u,v-4,16,4);
    for(const d of [0,8]){stroke(c,WOOD,u+d,v-4,u+d+6,v-1);stroke(c,IRON,u+d+6,v-4,u+d,v-1);}
  }
}
function collar(c:C,r:RoomDef,face:readonly[number,number,number],inward:1|-1):void{
  const [x,t,b]=face,f=b+1;
  if(!dry(r,x,x,f)||at(r,x,t-1)!=='#')return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.'||at(r,x+inward,y)!=='.')return;
  const u=px(x+(inward<0?1:0)),v=px(t),a=inward>0?u:u-24;
  ink(c,DARK,a,v-2,24,6);ink(c,IRON,a+1,v-1,22,4);ink(c,EDGE,a+2,v-1,20);rivet(c,a+6,v+1);rivet(c,a+17,v+1);
  wear(c,r,x,x,f);
}
function native(c:C,r:RoomDef):void{
  mount(c,r);bowl(c,r);
  reel(c,r,L.near[1],L.near[2],1);reel(c,r,L.far[0],L.far[2],-1);
  catchBed(c,r);
  for(const [a,b,f] of L.retry)tread(c,r,a,b,f);
  runs(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  wear(c,r,L.near[0],L.near[1],L.near[2]);wear(c,r,L.far[0],L.far[1],L.far[2]);
  collar(c,r,L.west,1);collar(c,r,L.east,-1);
}
function oldAir(c:C,r:RoomDef):void{
  collar(c,r,L.air,-1);
}
function oldFrame(c:C,r:RoomDef):void{
  collar(c,r,L.frame,1);
  // Only the new authored inset. Existing Empty Frame and
  // earlier mounted route retain their original painter prefix.
  wear(c,r,L.frame[0],42,L.frame[2]+1);
}
/** Narrow exact authored reciprocal pair. No old wet bubble,
 * photographic puzzle, or additional global light effects. */
export function underNegativeArchitecture(room:RoomDef,negative:RoomDef|undefined,air:RoomDef|undefined,frame:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredUnderNegative(room),oldA=room.id==='k_fann_air',oldF=room.id==='x_frame';
  const a=negativeLinked(local?room:negative,oldA?room:air,'air'),f=negativeLinked(local?room:negative,oldF?room:frame,'frame');
  if(local?!a&&!f:oldA?!a:oldF?!f:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(oldA)oldAir(c,room);else oldFrame(c,room);c.restore();
  };
}
