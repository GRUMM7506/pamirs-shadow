import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK03_LAYOUT as L,isAuthoredPamirTrack03} from '../world/pamir-track03-route';
import {isAuthoredPamirTrack02} from '../world/pamir-track02-route';
import {trackThreeLinked} from '../story/expedition-pamir-track-three-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#2a2d3c', WOOD='#66555e', HEMP='#a39689', IRON='#43586b',
  STEEL='#8298aa', SNOW='#bacbd8', STONE='#637080', RUST='#9d6663', ICE='#86adbd';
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
  for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,194)>.58){
    ink(c,IRON,p(x)+2,p(f)-2,12,2);ink(c,STEEL,p(x)+3,p(f)-2,10);
    if(hash2(x,f,195)>.83)ink(c,SNOW,p(x)+6,p(f)-3,6);
  }
}
/** Real wall grip guides are weathered brass/cloth wraps bolted to
 * actual stone, within the reachable face and never a new collider.
 * Different spacing on the two faces, not arrow or glowing answer. */
function gripFace(c:CanvasRenderingContext2D,r:RoomDef,tx:number,a:number,b:number,d:1|-1):void{
  const x=p(tx+(d===1?1:0));
  for(let y=a;y<=b;y++){
    if(!solid(r,tx,y)||at(r,tx+d,y)!=='.')continue;
    const v=p(y+.5),w=d===1?x:x-5;
    // Frost-free scars show actual usable face. A small pair of
    // weathered metal fasteners are seated partly in the true rock.
    ink(c,DARK,w,v-5,5,10);ink(c,IRON,w+1,v-4,3,8);
    ink(c,STEEL,w+1,v-4,2,2);
    if((y-a)%3===0){
      ink(c,HEMP,w,v-3,5,3);ink(c,RUST,w+1,v-2,3,2);
      bolt(c,x-d,v+4);
    }else ink(c,STONE,w+1,v+3,3,2);
  }
}
/** True low ceiling, worn underside contact with no invented beam
 * below its actual solid face. The contrast runs only over the
 * authored chamber, stopping before ice gap or another room. */
function lowRoof(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!r.rows[f]?.slice(a,b+1).split('').every(k=>k==='#'))return;
  for(let x=a;x<=b;x++){
    if(at(r,x,f+1)!=='.')continue;
    const u=p(x),v=p(f+1);
    ink(c,DARK,u+1,v,14,3);ink(c,STONE,u+2,v,12,2);
    if((x-a)%2===0){ink(c,STEEL,u+4,v+2,8);bolt(c,u+3,v+1);}
  }
}
/** Raw true ice only. Fine fracture streaks and edged survey
 * paint remain on the real contact and do not imply traction or
 * paint over the open dash gap. */
function iceLip(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='I'.repeat(b-a+1))return;
  for(let x=a;x<=b;x++){
    if(at(r,x,f-1)!=='.')continue;
    const u=p(x),v=p(f);
    stroke(c,ICE,u+1,v-2,u+13,v-2);
    stroke(c,SNOW,u+2,v-3,u+9,v-3);
    ink(c,STEEL,u+11,v-2,3);
  }
}
/** Real low work peg on hard approach under the wall chamber. It
 * stays low and clear of the player's body; no new UI or answer. */
function startPeg(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx,tx,f,2))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-19,v);
  ink(c,DARK,x-6,v-21,13,5);ink(c,IRON,x-5,v-20,11,3);
  ink(c,RUST,x-4,v-13,9,4);ink(c,HEMP,x-4,v-13,8);bolt(c,x,v-17);
}
/** Actual far glove hanging from the crossbeam at f−51. Both
 * uprights terminate on real hard ending shelf, not an empty box.
 * Wool/earned embroidery are live actor-only. */
function gloveRack(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,5))return;
  const x=p(tx+.5),v=p(f),y=v-51;
  for(const d of [-1,1]){
    post(c,x+d*23,y-2,v);
    stroke(c,DARK,x+d*23,v-20,x+d*12,y+5,5);
    stroke(c,WOOD,x+d*23,v-20,x+d*12,y+5,3);bolt(c,x+d*23,v-21);
  }
  ink(c,DARK,x-28,y-4,57,8);ink(c,WOOD,x-27,y-3,55,6);ink(c,HEMP,x-26,y-3,53);
  ink(c,DARK,x-6,y,13,6);ink(c,IRON,x-5,y+1,11,4);bolt(c,x,y+2);
  // Small spare thread spool at one side of the rack, not another
  // glove, pickup or duplicate earned trace.
  const a=x+15,z=v-5;
  for(let j=-5;j<=5;j++){
    const w=Math.floor(Math.sqrt(25-j*j));ink(c,DARK,a-w,z+j,2*w+1);
    if(w>1)ink(c,HEMP,a-w+1,z+j,2*w-1);
  }
  ink(c,WOOD,a-2,z-2,5,4);
}
/** Native one-way shafts and supports. The bracket terminates on
 * actual adjoining rock or a previous real plank above/below. */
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
/** Safety mesh over actual grounded stone catch, stitched edge
 * just above the true stone surface, not a false extra platform. */
function safety(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  const hard=r.rows[f]?.slice(a,b+1)==='#'.repeat(b-a+1),oneway=r.rows[f]?.slice(a,b+1)==='='.repeat(b-a+1);
  if(!hard&&!oneway)return;
  const x=p(a),z=p(b+1),v=p(f),y=hard?v-8:v+4;
  for(let u=x;u<z;u+=12){
    const w=Math.min(12,z-u);
    stroke(c,DARK,u,y,u+w-1,y+7,2);stroke(c,DARK,u+w-1,y,u,y+7,2);
    stroke(c,HEMP,u,y,u+w-1,y+7);stroke(c,WOOD,u+w-1,y,u,y+7);
  }
  stroke(c,DARK,x,y,z-1,y,3);stroke(c,HEMP,x,y,z-1,y);
  stroke(c,IRON,x,y+7,z-1,y+7,2);
  for(let tx=a;tx<=b;tx+=5){
    const u=p(tx+.5);
    if(solid(r,tx,f)||solid(r,tx,f+1)){
      ink(c,DARK,u-4,v-4,9,4);ink(c,STEEL,u-3,v-3,7,3);
    }
  }
}
/** Large ledges over a true low retrieval underpass have narrow
 * posts bolted to grounded catch stone. These background supports
 * don't add a collider, nor block the actual recovery route. */
function ledgeFoot(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(!solid(r,tx,top-1)||!solid(r,tx,bottom))return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=p(tx+.5),a=p(top),v=p(bottom);
  post(c,x,a,v);
  stroke(c,DARK,x,v-5,x+d*14,a+5,5);stroke(c,WOOD,x,v-5,x+d*14,a+5,3);bolt(c,x,a+5);
}
/** Distant distinctive white ridge seen from the actual far
 * terrace. Faceted asymmetrical summit and foot taper into the
 * existing native horizon, never a floating island or doorway. */
function vista(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(dry(r,a,b,f,5))whiteRidge(c,a,b,f);
}
function whiteRidge(c:CanvasRenderingContext2D,a:number,b:number,f:number):void{
  const x=p(a),v=p(f),w=p(b-a+1);
  const peaks=[[0,0],[.12,8],[.24,26],[.33,42],[.39,28],[.46,52],[.56,64],[.61,56],[.67,55],[.72,41],[.8,29],[.9,12],[1,0]] as const;
  const near=[[0,0],[.12,6],[.3,15],[.45,9],[.67,18],[.83,8],[1,0]] as const;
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
      if(a<v-33)ink(c,SNOW,x+i,a,1,Math.min(v-a,3+Math.floor(hash2(i,f,194)*8)));
      if(a<v-27&&hash2(i,194,f)>.55)ink(c,STEEL,x+i,a+8,1,Math.min(8,v-a-8));
    }
    if(b<v){ink(c,'#53677a',x+i,b,1,v-b);ink(c,STONE,x+i,b,1,2);}
  }
}

/** The previously authored far white ridge is identical over the
 * new real one-way descent mouth. The caller already proves the
 * strict mutual Track04 link; this exact mixed floor guard prevents
 * a redraw on the ordinary old hard vista or any malformed shelf. */
export function mittenLinkedWhiteRidge(c:CanvasRenderingContext2D,r:RoomDef):void{
  if(!isAuthoredPamirTrack03(r)||r.rows[11]?.slice(130,139)!=='='.repeat(9)||
    r.rows[11]?.slice(139,146)!=='#'.repeat(7))return;
  for(let y=6;y<=10;y++)if(r.rows[y]?.slice(130,146)!=='.'.repeat(16))return;
  whiteRidge(c,130,145,11);
}
/** Quiet repair nook on actual dry lower stone: a small stitching
 * bench, with real spools/needle, not a duplicate glove or reward. */
function repairBench(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,3))return;
  const x=p(tx+.5),v=p(f);
  post(c,x-16,v-23,v);post(c,x+16,v-23,v);
  ink(c,DARK,x-23,v-24,47,6);ink(c,WOOD,x-22,v-23,45,4);ink(c,HEMP,x-21,v-23,43);
  for(const [dx,rad] of [[-10,7],[3,5]] as const){
    const u=x+dx,y=v-24-rad;
    for(let j=-rad;j<=rad;j++){
      const w=Math.floor(Math.sqrt(rad*rad-j*j));ink(c,DARK,u-w,y+j,2*w+1);
      if(w>2)ink(c,HEMP,u-w+1,y+j,2*w-1);
      if(w>4&&Math.abs(j)<rad/2)ink(c,WOOD,u-w+3,y+j,2*w-5);
    }
    ink(c,DARK,u-2,y-2,5,5);ink(c,IRON,u-1,y-1,3,3);
  }
  stroke(c,DARK,x+10,v-26,x+19,v-37,3);stroke(c,STEEL,x+10,v-26,x+19,v-37);
  stroke(c,HEMP,x+14,v-25,x+18,v-27);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  // Quiet approach terraces and the genuine first shaft.
  for(const [a,b,f] of [[3,24,11],[25,34,14],[35,39,15],[50,63,15],[95,103,11],[104,117,14],[118,128,11],[129,146,11]] as const)wear(c,r,a,b,f);
  treads(c,r,L.lowerShaft.span[0],L.lowerShaft.span[1],L.lowerShaft.treads);
  wear(c,r,21,39,30);repairBench(c,r,29,30);
  const [lx,lt,lb]=L.leftWall,[rx,rt,rb]=L.rightWall,[ca,cb,cf]=L.ceiling;
  gripFace(c,r,lx,lt,lb,1);gripFace(c,r,rx,rt,rb,-1);lowRoof(c,r,ca,cb,cf);
  const [ia,ib,ifloor]=L.ice;iceLip(c,r,ia,ib,ifloor);
  // Both real hard launch/landing slabs above the catch have a
  // genuine roof underside. Their cold knees reach the actual bed.
  const [la,lh,lf]=L.launch,[fa,fh,ff]=L.finish,[na,nb,nf]=L.net;
  for(const tx of [la+3,lh-1])ledgeFoot(c,r,tx,lf+4,nf,tx===la+3?1:-1);
  for(const tx of [fa,fh])ledgeFoot(c,r,tx,ff+3,nf,tx===fa?1:-1);
  safety(c,r,na,nb,nf);startPeg(c,r,L.control[0],L.control[1]+1);wear(c,r,fa,fh,ff);
  gloveRack(c,r,L.glove[0],L.glove[1]+1);
  // Broad, quiet actual far ledge; visible white ridge is distant
  // atmosphere rather than a hint through the future closed wall.
  vista(c,r,130,145,11);
  // Future lower right cell remains stone: no art or shaft preview.
}
function prior(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of L.priorSteps)treads(c,r,a,b,[f]);
  // Any genuinely new short tread without a side rock is supported
  // by the next true lower landing/shaft plank, not suspended alone.
  for(const [a,b,f] of L.priorSteps)for(const tx of [a,b]){
    if(at(r,tx,f)!=='=')continue;
    if(solid(r,tx-1,f)||solid(r,tx+1,f))continue;
    let y=f+1;while(y<=f+4&&at(r,tx,y)==='.')y++;
    if(y<=f+4&&['#','='].includes(at(r,tx,y)??'')){
      const u=p(tx+.5),v=p(f);
      post(c,u,v+5,p(y));bolt(c,u,v+5);
    }
  }
}
/** Exact local static graphics. Preserve all old Track02 flags,
 * sail, meshes, controls and scenery as byte-identical painter
 * prefix; append only the genuinely opened roof collar art. */
export function pamirTrackMittenArchitecture(room:RoomDef,two:RoomDef|undefined,three:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirTrack03(room),old=isAuthoredPamirTrack02(room);
  if((!local&&!old)||!trackThreeLinked(old?room:two,local?room:three))return base;
  return(c,lights)=>{
    if(old)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else prior(c,room);
    c.restore();
  };
}
