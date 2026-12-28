import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredFannBellows} from '../world/fann-bellows';
import {FANN_SUMP_LAYOUT as S,FANN_SUMP_SERVICE as R,isAuthoredFannSump,fannSumpServiceMounted} from '../world/fann-sump';
import {sumpLinked} from '../story/expedition-fann-sump-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#31283a', IRON='#51475a', EDGE='#918097', COPPER='#ad876c', PALE='#c6ae96';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function dryGround(r:RoomDef,l:number,h:number,f:number,head=2):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function wetGround(r:RoomDef,l:number,h:number,f:number,head=2):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='~')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,IRON,u-6,v-4,13,3);ink(c,EDGE,u-4,v-3,9);
}
function rivet(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,COPPER,x-1,y-1,3,2);ink(c,PALE,x,y-1,1);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-5,y,11,v-y);ink(c,IRON,u-3,y+2,7,v-y-5);ink(c,EDGE,u-2,y+3,1,v-y-7);
  for(let h=y+12;h<v-8;h+=17){ink(c,DARK,u-4,h,9,3);rivet(c,u-2,h+1);}
  foot(c,u,v);
}
function rail(c:CanvasRenderingContext2D,x:number,y:number,w:number):void{
  ink(c,DARK,x,y,w,7);ink(c,IRON,x+1,y+1,w-2,5);ink(c,EDGE,x+2,y+1,w-4);
  for(let i=6;i<w-5;i+=10)if(hash2(x,i,181)>.37)rivet(c,x+i,y+3);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++){
    if(!dryGround(r,x,x,f,1)&&!wetGround(r,x,x,f,1))continue;
    if(hash2(x,f,181)<.72)continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,IRON,u+3,v-2,10);
    if(hash2(x,f,81)>.63)ink(c,EDGE,u+6,v-3,4);
  }
}
/** Scuffed steel mounted against a genuine solid bank. Its color is
 * restrained, and only the exposed wet face rather than the water lane
 * receives bolts. No painted barrier or fake open crossing. */
function wetFace(c:CanvasRenderingContext2D,r:RoomDef,x:number,t:number,b:number,side:-1|1):void{
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='#'||at(r,x+side,y)!=='~')return;
  const u=px(x+(side===1?1:0)),a=px(t),v=px(b+1);
  ink(c,DARK,u+(side<0?-6:0),a,6,v-a);
  ink(c,IRON,u+(side<0?-5:1),a+1,4,v-a-2);
  ink(c,EDGE,u+(side<0?-5:3),a+3,1,v-a-5);
  for(let y=a+9;y<v-6;y+=18){
    ink(c,DARK,u+(side<0?-8:0),y,8,4);
    ink(c,COPPER,u+(side<0?-6:2),y+1,4,2);
    ink(c,PALE,u+(side<0?-5:3),y+1,1);
  }
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,d:number,f:number):boolean{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return false;
  const u=px(x+(d>0?1:0)),v=px(f),long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.';
  stroke(c,DARK,u+d*2,v+(long?27:13),u-d*16,v+8,4);
  stroke(c,EDGE,u,v+(long?26:12),u-d*16,v+8,2);
  if(long)rivet(c,u-d*5,v+24);
  return true;
}
function dryTread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(cheek(c,r,x,d,f))continue;
    const u=px(x+.5),v=px(f)+4;
    let bottom=f+1;
    while(bottom<=f+4&&at(r,x,bottom)==='.')bottom++;
    if(bottom<=f+4&&at(r,x,bottom)==='#'){post(c,u,v,px(bottom));continue;}
    let roof=f-1;
    while(roof>=0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof<=5&&at(r,x,roof)==='#'){
      const y=px(roof+1);
      if(v>y){ink(c,DARK,u-2,y,5,v-y);ink(c,EDGE,u,y,1,v-y);rivet(c,u,v-2);}
    }
  }
}
/** Narrow iron link—contrast survives the cave's darkness without
 * making a little bright circle that could be mistaken for an air bubble. */
function link(c:CanvasRenderingContext2D,x:number,y:number,turn:boolean):void{
  if(turn){
    ink(c,DARK,x-3,y-2,7,5);ink(c,EDGE,x-2,y-1,5,1);
    ink(c,IRON,x-2,y,1,1);ink(c,IRON,x+2,y,1,1);
    ink(c,COPPER,x-1,y+1,3,1);
  }else{
    ink(c,DARK,x-2,y-3,5,7);ink(c,EDGE,x-1,y-2,2,1);
    ink(c,IRON,x-1,y-1,1,3);ink(c,COPPER,x+1,y-1,1,3);
    ink(c,PALE,x-1,y+2,3,1);
  }
}
/** A spare chain hangs from a short grounded maintenance rack, with a
 * loop of heavy slack over its lower boot. It is not a ladder, opening,
 * bubble column or glowing collectible. */
function chain(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!dryGround(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f),a=u-17,b=u+17,y=v-40;
  post(c,a+3,y+3,v);post(c,b-3,y+3,v);
  rail(c,a-3,y,b-a+7);
  // Dark bracket carries the ring that actually supports the chain.
  stroke(c,DARK,a+4,y+9,a+11,y+3,3);stroke(c,EDGE,a+4,y+9,a+11,y+3);
  stroke(c,DARK,b-4,y+9,b-11,y+3,3);stroke(c,EDGE,b-4,y+9,b-11,y+3);
  ink(c,DARK,u-5,y+5,11,5);ink(c,IRON,u-3,y+6,7,3);
  rivet(c,u,y+7);
  for(let j=0;j<4;j++)link(c,u-4,y+13+j*6,j%2===1);
  // Fold of the same spare chain resting on the real floor.
  for(const [dx,dy,turn] of [[-3,-7,true],[3,-5,false],[9,-7,true],[14,-5,false]] as const)
    link(c,u+dx,v+dy,turn);
}
/** Frayed mineral/iron strip above the genuine dry bank. Small rear
 * crystal facets grow out of real ground, never from a water cell. */
function mineral(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!dryGround(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const [dx,w,h] of [[-9,9,17],[0,10,25],[8,8,13]] as const){
    for(let y=0;y<h;y++){
      const a=Math.floor((h-y)*w/(2*h));
      ink(c,y<h/2?'#55475e':'#40374f',u+dx-a,v-1-y,2*a+1);
      if(y>3&&a>1)ink(c,'#85738c',u+dx-1,v-1-y,1);
    }
    ink(c,IRON,u+dx-w/2,v-3,w,2);
  }
}
/** Trace only contiguous actual wet faces. A side interrupted by an air
 * refuge or a live underwater elbow never receives a fake closing plate. */
function wetSpans(c:CanvasRenderingContext2D,r:RoomDef,x:number,a:number,b:number,d:-1|1):void{
  for(let y=a;y<=b;){
    if(at(r,x,y)!=='#'||at(r,x+d,y)!=='~'){y++;continue;}
    const t=y;while(y<=b&&at(r,x,y)==='#'&&at(r,x+d,y)==='~')y++;
    wetFace(c,r,x,t,y-1,d);
  }
}
/** Short bracket on a dry refuge's real masonry. Nothing crosses the
 * wet mouth or head-clear opening; bolts stay on its visible cheeks. */
function pocketTrim(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,a:number,b:number):void{
  for(const [x,d] of [[l-1,1],[h+1,-1]] as const){
    for(let y=a;y<=b;y++){
      if(at(r,x,y)!=='#'||at(r,x+d,y)!=='.')continue;
      const u=px(x+(d===1?1:0)),v=px(y);
      ink(c,DARK,u+(d===1?0:-5),v+1,5,14);ink(c,IRON,u+(d===1?1:-4),v+2,3,12);
      ink(c,EDGE,u+(d===1?3:-4),v+3,1,10);
      if(y===b||y===a)rivet(c,u+(d===1?3:-3),v+9);
    }
  }
}
function stopper(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,t:number,b:number):void{
  // The heavy stopper is actual masonry, with a real ceiling join.
  // Mark its two exposed side faces only, including the underwater lower
  // tip. The open passage below remains visibly unpainted water.
  for(let x=l;x<=h;x++){
    if(at(r,x,t-1)!=='#')return;
    for(let y=t;y<=b;y++)if(at(r,x,y)!=='#')return;
    if(at(r,x,b+1)!=='~')return;
  }
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=px(x+(d===1?1:0));
    for(let y=t;y<=b;y++){
      if(at(r,x+d,y)!=='.')continue;
      const v=px(y);
      ink(c,DARK,u+(d<0?-8:0),v,8,TILE);ink(c,IRON,u+(d<0?-6:1),v+1,5,TILE-2);
      ink(c,EDGE,u+(d<0?-6:5),v+2,1,TILE-3);
      if(y===t||y===b||y%2===0){
        ink(c,DARK,u+(d<0?-10:0),v+6,10,4);rivet(c,u+(d<0?-5:5),v+8);
      }
    }
    wetSpans(c,r,x,t,b,d);
    // Old hoist fitting, attached to actual dry masonry above water.
    // A short ratchet/bracket on one cheek and a blunt strap on the
    // other make this read as a stopped industrial shutter, not a
    // freestanding rectangular rock or a climbable rope.
    const y=t+1;
    if(at(r,x,y)==='#'&&at(r,x,y+1)==='#'&&at(r,x+d,y)==='.'&&
      at(r,x+d,y+1)==='.'&&at(r,x+2*d,y)==='.'){
      const v=px(y)+8;
      if(d===1){
        stroke(c,DARK,u,v+14,u+14,v+5,4);stroke(c,IRON,u,v+14,u+14,v+5,2);
        ink(c,DARK,u+1,v-7,20,13);ink(c,IRON,u+2,v-6,18,11);
        const cx=u+15,cy=v;
        ink(c,DARK,cx-4,cy-8,9,17);ink(c,DARK,cx-8,cy-4,17,9);
        ink(c,IRON,cx-3,cy-7,7,15);ink(c,IRON,cx-7,cy-3,15,7);
        ink(c,EDGE,cx-2,cy-6,5,13);ink(c,EDGE,cx-6,cy-2,13,5);
        ink(c,DARK,cx-2,cy-2,5,5);rivet(c,cx,cy);
      }else{
        ink(c,DARK,u-11,v-7,11,26);ink(c,IRON,u-10,v-6,9,23);
        ink(c,EDGE,u-9,v-5,2,20);rivet(c,u-5,v-4);rivet(c,u-5,v+15);
        stroke(c,DARK,u-1,v+18,u-15,v+4,3);stroke(c,IRON,u-1,v+18,u-15,v+4);
      }
    }
  }
  // Three small fastened tabs along the lower stone edge make the
  // underside of the stopper readable. Each is attached directly to
  // its solid roof tile, not a freestanding horizontal underwater bar.
  for(let x=l;x<=h;x++){
    const u=px(x+.5),v=px(b+1);
    ink(c,DARK,u-5,v,11,4);ink(c,IRON,u-4,v,9,3);
    ink(c,EDGE,u-3,v+2,7,1);rivet(c,u,v+1);
  }
}
/** Dry upper bank and steel crest rooted in the rock. The lip stays
 * readable on low lantern settings, never a line across water. */
function bankLip(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,side:-1|1):void{
  if(!dryGround(r,x,x,f,2)||at(r,x+side,f)!=='~')return;
  const u=px(x+(side>0?1:0)),v=px(f),a=u+(side<0?0:-12);
  ink(c,DARK,a,v-5,12,5);ink(c,IRON,a+1,v-4,10,3);ink(c,EDGE,a+2,v-4,8);
  rivet(c,a+5,v-3);
}
/** Ordinary bank fixture behind the route—grounded timber and metal
 * trays, never another inspect point or decorative fake passage. */
function rack(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!dryGround(r,x-2,x+2,f,3))return;
  const u=px(x+.5),v=px(f),a=u-28,b=u+28;
  post(c,a+5,v-21,v);post(c,b-5,v-21,v);
  rail(c,a,v-24,b-a+1);
  for(const dx of [-14,7]){
    ink(c,DARK,u+dx-8,v-35,17,11);ink(c,IRON,u+dx-6,v-34,13,9);
    ink(c,EDGE,u+dx-5,v-33,11);rivet(c,u+dx-4,v-30);
  }
  stroke(c,DARK,a+8,v-5,b-8,v-18,3);stroke(c,IRON,a+8,v-5,b-8,v-18);
}
/** The service grate is genuine one-way support; the old maintenance
 * chain hangs along a real rock cheek, never across the player's shaft.
 * Missing/edited mounts produce no painted aperture or false sign. */
function serviceWell(c:CanvasRenderingContext2D,r:RoomDef):void{
  if(!fannSumpServiceMounted(r))return;
  const [l,h,f]=R.grate,u=px(h+1),top=px(f),footY=px(R.floor);
  dryTread(c,r,l,h,f);
  // Steel sockets fastened onto the solid rims, not across open air.
  for(const x of [px(l)-3,u-2]){
    ink(c,DARK,x,top-3,5,8);ink(c,IRON,x+1,top-2,3,6);rivet(c,x+2,top+1);
  }
  // The upper foot of the chain and the worn strap beside the right wall.
  ink(c,DARK,u-7,top+4,9,10);ink(c,IRON,u-6,top+5,7,8);
  rivet(c,u-3,top+8);
  for(let y=top+16,i=0;y<footY-12;y+=7,i++){
    link(c,u-5,y,i%2===1);
    if(i%4===0)ink(c,EDGE,u-2,y,2,3);
  }
  // Last links lie on the solid lower landing. The diagonal cheek ends
  // before the true lateral opening, never drawing a false gate.
  link(c,u-6,footY-7,false);link(c,u-12,footY-4,true);
  const out=px(R.outlet[0]),outTop=px(R.outlet[1]);
  ink(c,DARK,out,outTop-3,TILE,3);ink(c,IRON,out+1,outTop-2,TILE-2,1);
  ink(c,DARK,out,footY-2,TILE,2);ink(c,EDGE,out+2,footY-2,TILE-4,1);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  // True underwater ceiling hatch and the nearby dry head-clear refuge.
  // The iron collar follows only exposed raw water against masonry.
  const [l,h,ry]=S.roof,[,,,poolBottom]=S.entryPool,[al,atop,ah,ab]=S.entryAir;
  wetSpans(c,r,l-1,ry,poolBottom,1);wetSpans(c,r,h+1,ry,poolBottom,-1);
  pocketTrim(c,r,al,ah,atop,ab);
  bankLip(c,r,S.rightBank[0],S.rightBank[2],-1);
  wear(c,r,...S.rightBank);
  for(const [left,right,floor] of S.topTreads)wear(c,r,left,right,floor);
  // Upper service walk and the right dry shaft. A few grounded
  // original mining fixtures, no gate or secret painting.
  mineral(c,r,47,11);rack(c,r,57,11);mineral(c,r,86,11);
  wear(c,r,34,101,11);
  for(const f of S.shaft.treads)dryTread(c,r,S.shaft.span[0],S.shaft.span[1],f);
  serviceWell(c,r);
  // Actual deep tank: visible stopper face and the chain on the
  // opposite dry shelf. No static bubbles/pointers on either side.
  const [sl,st,sh,sb]=S.stopper;
  stopper(c,r,sl,sh,st,sb);
  bankLip(c,r,S.leftDry[1],S.leftDry[2],1);bankLip(c,r,S.rightDry[0],S.rightDry[2],-1);
  wear(c,r,...S.leftDry);wear(c,r,...S.rightDry);
  chain(c,r,S.chain[0],S.chain[1]+1);mineral(c,r,66,S.leftDry[2]);
  const [pl,,ph,pb]=S.pool;wear(c,r,pl,ph,pb+1);
}
/** The newly authored Bellows wet service route receives only its own
 * actual shaft collar and recovery-pocket cheek trim. The existing
 * dry bellows machines, signs and painter coordinates are untouched. */
function bellowsCollar(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,,h,b]=S.bellowsShaft,iy=S.intake[2],[,,,eb]=S.bellowsElbow;
  wetSpans(c,r,l-1,iy+1,b,1);wetSpans(c,r,h+1,iy+1,eb,-1);
  const [tl,tt,th,tb]=S.bellowsThroat;
  wetSpans(c,r,tl-1,tt,tb,1);wetSpans(c,r,th+1,eb+1,tb,-1);
  const [al,atop,ah,ab]=S.bellowsRecovery;pocketTrim(c,r,al,ah,atop,ab);
}
/** No art for unbuilt/malformed routes or atlas/classic clones. The
 * old Bellows painter remains first and the new accents are confined to
 * the new reciprocal shaft. The native room gets grounded custom art. */
export function fannSumpArchitecture(room:RoomDef,sump:RoomDef|undefined,bellows:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredFannSump(room),source=isAuthoredFannBellows(room);
  if((!local&&!source)||!sumpLinked(local?room:sump,source?room:bellows))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else bellowsCollar(c,room);
    c.restore();
  };
}
