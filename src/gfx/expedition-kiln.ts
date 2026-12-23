import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { isAuthoredWaterGauge } from '../world/expedition-water-gauge';
import { KILN_LAYOUT as K,isAuthoredKiln } from '../world/kiln-route';
import { kilnLinked } from '../story/expedition-kiln-route';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
type Span=readonly [number,number,number];
const EDGE='#493337', LOAM='#775253', FIREBRICK='#977164', SHADE='#59464b';
const WOOD='#765547', WEAR='#a07d66', PIN='#b6997c', COLD='#635960';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const dry=(r:RoomDef,x:number,f:number)=>at(r,x,f)==='#'&&at(r,x,f-1)==='.';

function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

function post(c:CanvasRenderingContext2D,x:number,top:number,bottom:number):void{
  ink(c,EDGE,x-3,top,7,bottom-top);
  ink(c,WOOD,x-2,top+1,5,bottom-top-2);
  ink(c,WEAR,x-1,top+2,1,bottom-top-4);
  for(let y=top+7;y<bottom-5;y+=11)ink(c,SHADE,x-2,y,5);
  ink(c,COLD,x-5,top,11,3);
  ink(c,WOOD,x-4,bottom-3,9,3);
  ink(c,PIN,x-1,bottom-3,3);
}

function course(c:CanvasRenderingContext2D,lo:number,hi:number,y:number,row:number,shade=false):void{
  const tone=shade?'#674c50':FIREBRICK;
  ink(c,EDGE,lo,y,hi-lo,5);
  for(let x=lo-6+(row%2)*5;x<hi;x+=14){
    const a=Math.max(x,lo+1),b=Math.min(x+12,hi-1);
    ink(c,(row+x)%5===0?LOAM:tone,a,y+1,b-a,4);
    if(b-a>=4&&(x+row)%3===0)ink(c,'#af8a75',a+1,y+1,b-a-2);
  }
}

function coldKiln(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(![x-2,x-1,x,x+1,x+2].every(i=>dry(r,i,f)))return;
  const u=px(x+.5),y=px(f);
  // Closed chimney drains into the dome; its capped end does not read as a passage.
  for(let h=0;h<37;h+=5)course(c,u-8+(h>>4),u+9-(h>>4),y-94+h,h>>2,true);
  ink(c,EDGE,u-11,y-96,23,4);ink(c,LOAM,u-10,y-96,21);
  // Round firebrick fabric, with courses getting wider toward the firing bed.
  for(let j=0;j<11;j++){
    const a=Math.sqrt(Math.max(0,1-((j-10)/11)**2));
    const w=Math.round(40*a);
    course(c,u-w,u+w+1,y-61+j*5,j,j%3===2);
  }
  ink(c,EDGE,u-42,y-8,85,8);
  ink(c,LOAM,u-40,y-7,81,5);
  ink(c,FIREBRICK,u-38,y-7,77);
  // The old stoke plate is low and dusted shut: no black hero-height opening,
  // orange fire or accessibility tell competing with the live enemies.
  for(let j=0;j<16;j++){
    const w=13-(j<4?3-j:0);
    ink(c,j%4===0?FIREBRICK:EDGE,u-w,y-23+j,2*w+1);
    ink(c,'#715354',u-w+2,y-22+j,2*w-3);
  }
  for(const a of [-9,-4,6])ink(c,SHADE,u+a,y-12,4,1);
  ink(c,PIN,u+5,y-16,2);
}

function ceramic(c:CanvasRenderingContext2D,x:number,y:number,width:number,h:number,seed:number):void{
  for(let j=0;j<h;j++){
    const d=Math.max(2,j<4?width*.42:width*Math.sin((j+2)*Math.PI/(h+6)));
    ink(c,EDGE,x-d,y-h+j,d*2+1);
    ink(c,seed?LOAM:FIREBRICK,x-d+1,y-h+j,d*2-2);
    if(j>4&&j<h-4)ink(c,seed?'#907567':'#b2876c',x-d+2,y-h+j,1);
  }
  ink(c,WEAR,x-width*.44-1,y-h,width*.8+4);
}

function potShelf(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(![tx-1,tx,tx+1].every(x=>dry(r,x,f)))return;
  const x=px(tx+.5),y=px(f);
  post(c,x-14,y-11,y);post(c,x+14,y-11,y);
  ink(c,EDGE,x-18,y-12,37,4);
  ink(c,WEAR,x-17,y-12,35);
  ceramic(c,x-11,y-12,6,17,0);ceramic(c,x+2,y-12,6,14,1);ceramic(c,x+13,y-12,4,11,0);
}

function dryLip(c:CanvasRenderingContext2D,r:RoomDef,[left,right,f]:Span):void{
  for(let i=left;i<=right;i++){
    if(!dry(r,i,f))continue;
    const h=hash2(i,f,165);
    if(h<.31)continue;
    const x=px(i),y=px(f);
    ink(c,SHADE,x+2,y-2,13,2);
    ink(c,h>.64?FIREBRICK:LOAM,x+3+Math.floor(h*4),y-2,7);
    if(h>.74)ink(c,COLD,x+6,y-4,2);
  }
}

function anchored(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,sx:number,sy:number):boolean{
  if(at(r,x,f)!=='='||at(r,sx,sy)!=='#')return false;
  const u=px(x+.5),v=px(f)+4,a=px(sx+(sx<x?.94:.06)),b=px(sy)+(sy>f&&at(r,sx,sy-1)==='.'?-5:5);
  stroke(c,EDGE,u,v,a,b,5);
  stroke(c,WOOD,u,v-1,a,b-1,2);
  ink(c,COLD,u-4,v-2,9,4);
  ink(c,PIN,u-1,v-1,2);
  return true;
}

function seat(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number,floor:number,treads:readonly number[]):void{
  if(at(r,x,y)!=='='||!dry(r,x,floor))return;
  const u=px(x+.5);
  post(c,u,px(y)+4,px(floor));
  for(const a of treads)if(at(r,x,a)==='='){
    ink(c,EDGE,u-4,px(a)+2,9,4);
    ink(c,WOOD,u-3,px(a)+2,7,2);
    ink(c,PIN,u-1,px(a)+3,3);
  }
}

function cheeks(c:CanvasRenderingContext2D,r:RoomDef,[a,b]:readonly [number,number],treads:readonly number[]):void{
  for(const f of treads)for(const [x,d] of [[a,-1],[b,1]] as const)
    for(const dy of [0,-1,1])if(anchored(c,r,x,f,x+d,f+dy))break;
}

function jamb(c:CanvasRenderingContext2D,r:RoomDef,[x,first,last]:Span):void{
  const d=x===0?1:-1;
  if(at(r,x,first-1)!=='#'||!dry(r,x+d,last+1))return;
  const u=px(x+d+.5),y=px(first),end=px(last+1),s=px(x+(d>0?1:0));
  post(c,u,y-4,end);
  ink(c,EDGE,Math.min(s,u),y-5,Math.abs(s-u),5);
  ink(c,WEAR,Math.min(s,u)+1,y-4,Math.abs(s-u)-2,2);
  ink(c,PIN,u-1,y-1,2);
}

/** Author-only static kiln architecture. No lamp state, combat tells, stamp,
 * reward or room-actor state is visible in a baked neighboring view. */
export function kilnArchitecture(room:RoomDef,kilnRoom?:RoomDef,gaugeRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredKiln(room),kiln=native?room:kilnRoom,gauge=isAuthoredWaterGauge(room)?room:gaugeRoom;
  const linked=kilnLinked(kiln,gauge),collar=linked&&room===gauge;
  if(!native&&!collar)return base;
  return(c,g)=>{
    if(!native)base?.(c,g);
    c.save();
    if(native){
      const f=K.arena[2],r=K.refuge,q=K.lower;
      coldKiln(c,room,29,f);
      potShelf(c,room,66,f);
      for(const x of [r[0]+1,r[1]-1])seat(c,room,x,r[2],f,[r[2]]);
      dryLip(c,room,K.arena);
      // Low retreat/staging can be read independently of the active trial.
      // The middle stays dry and the native boards always have a stone/wood seat.
      cheeks(c,room,q.west,q.treads);
      cheeks(c,room,q.east,q.treads);
      for(const x of [q.west[0],q.east[1]])seat(c,room,x,q.treads[3],q.floor,[q.treads[3]]);
      dryLip(c,room,[q.west[0],q.east[1],q.floor]);
      potShelf(c,room,q.staging[0],q.floor);
      if(linked)jamb(c,room,K.gauge.kiln);
    }
    if(collar){
      const [l,r,f]=K.upperApproach.perch;
      dryLip(c,room,[0,r,f]);
      // A taupe lower sill stops before the old wet bell; the older scene
      // stays painted by its own architecture and no new water/light is added.
      if(dry(room,l,f)&&dry(room,r,f))ink(c,COLD,px(l)+1,px(f)-2,px(r-l+1)-2,1);
      // Bind only the shore end of the real one-way board to its old stone perch.
      // Its outward edge and the wet bell mouth below remain free of scenery.
      const [shore,,returnFloor]=K.upperApproach.returnTread;
      anchored(c,room,shore,returnFloor,r,f);
      jamb(c,room,K.gauge.gauge);
    }
    c.restore();
  };
}
