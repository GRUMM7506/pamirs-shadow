import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_TRACK_LAYOUT as L,isAuthoredPamirTrack} from '../world/pamir-track-route';
import {isAuthoredWatchRear} from '../world/expedition-watch-rear';
import {trackLinked} from '../story/expedition-pamir-track-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#2a2d3c', WOOD='#66555e', HEMP='#a39689', IRON='#43586b',
  STEEL='#8298aa', SNOW='#bacbd8', RED='#9d6663', STONE='#637080';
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
/** Only actual earned dry shelf, cold boot/sled edge marks; no
 * visual trail across any stone or unplayable border. */
function wear(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,192)>.55){
    ink(c,IRON,p(x)+2,p(f)-2,12,2);ink(c,STEEL,p(x)+3,p(f)-2,10);
    if(hash2(x,f,193)>.8)ink(c,SNOW,p(x)+6,p(f)-3,6);
  }
}
/** Real one-way traverse treads are braced into the actual opposing
 * wall. Short otherwise freestanding treads hang from the previous
 * support, with strict solid/air guards. */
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
        if(y>=f-4&&['#','I','='].includes(at(r,tx,y)??'')){
          const u0=p(tx+.5);stroke(c,DARK,u0,p(y)+4,u0,v+5,3);stroke(c,STEEL,u0,p(y)+4,u0,v+5);bolt(c,u0,v+5);
        }
      }
    }
  }
}
/** Art follows exact collision net; no extra ledge outside this
 * true rectangular support. Each end is tied to real stone or a
 * grounded post beneath it. */
function catchNet(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  const x=p(a),z=p(b+1),v=p(f);
  const ends=[[a,-1],[b,1]] as const;
  for(const [tx,d] of ends){
    if(solid(r,tx+d,f)||solid(r,tx+d,f+1))continue;
    let y=f+1;while(y<=f+4&&at(r,tx,y)==='.')y++;
    if(y>f+4||!solid(r,tx,y))return;
  }
  // Mesh hangs beneath actual contact, not above or beyond it.
  for(let u=x;u<z;u+=12){
    const w=Math.min(12,z-u),h=11;
    stroke(c,DARK,u,v+3,u+w-1,v+h,2);stroke(c,DARK,u+w-1,v+3,u,v+h,2);
    stroke(c,HEMP,u,v+3,u+w-1,v+h);stroke(c,WOOD,u+w-1,v+3,u,v+h);
  }
  stroke(c,DARK,x,v+4,z-1,v+4,3);stroke(c,HEMP,x,v+4,z-1,v+4);
  stroke(c,IRON,x,v+12,z-1,v+12,2);
  for(const [tx,d] of ends){
    const u=p(tx+(d===1?1:0));
    if(solid(r,tx+d,f)||solid(r,tx+d,f+1)){
      stroke(c,DARK,u-d*4,v+5,u+d*2,v+16,4);stroke(c,STEEL,u-d*4,v+5,u+d*2,v+16,2);bolt(c,u+d*2,v+16);
    }else{
      let y=f+1;while(y<=f+4&&at(r,tx,y)==='.')y++;
      post(c,p(tx+.5),v+6,p(y));
    }
  }
  // Genuine long catch has additional short rooted shoes.
  for(let tx=a+7;tx<b-3;tx+=7){
    if(solid(r,tx,f+2)&&at(r,tx,f+1)==='.')post(c,p(tx+.5),v+12,p(f+2));
  }
}
function winchStand(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  // The actual x17 control is beside a real ladder tread at x16.
  // Its narrow central stand stays on the dry launch, instead of
  // assuming the neighbouring shaft is an unobstructed wide floor.
  if(!dry(r,tx,tx,f,3))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-33,v);
  for(const d of [-1,1]){
    stroke(c,DARK,x,v-14,x+d*10,v-28,4);
    stroke(c,HEMP,x,v-14,x+d*10,v-28);bolt(c,x+d*9,v-27);
  }
  ink(c,DARK,x-13,v-35,27,6);ink(c,WOOD,x-12,v-34,25,4);ink(c,HEMP,x-11,v-34,23);
  ink(c,DARK,x-10,v-11,21,6);ink(c,IRON,x-9,v-10,19,4);bolt(c,x,v-8);
}
function pole(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-1,tx+1,f,4))return;
  const x=p(tx+.5),v=p(f);
  post(c,x,v-46,v);ink(c,DARK,x-5,v-48,11,5);ink(c,STEEL,x-4,v-47,9,3);
  ink(c,RED,x-4,v-32,9,4);ink(c,RED,x-4,v-21,9,3);
  ink(c,SNOW,x-3,v-32,7);bolt(c,x,v-44);
}
/** Distant cold ridge tapers down into true snow shelf. An actual
 * alpine backdrop, not an enclosed picture frame or false route. */
function vista(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,5))return;
  const u=p(a),v=p(f),w=p(b-a+1);
  const peak=[[0,0],[.09,12],[.16,29],[.23,37],[.28,26],[.36,52],[.40,60],[.47,44],[.54,33],[.61,52],[.66,61],[.69,51],[.78,33],[.86,43],[.94,16],[1,0]] as const;
  const nearPeak=[[0,0],[.11,5],[.27,18],[.34,13],[.43,9],[.58,20],[.71,7],[.86,11],[1,0]] as const;
  const sample=(k:number,pts:readonly (readonly[number,number])[])=>{
    for(let i=1;i<pts.length;i++)if(k<=pts[i]![0]){
      const [a,h]=pts[i-1]!,[b,z]=pts[i]!;return Math.round(h+(z-h)*(k-a)/(b-a));
    }
    return 0;
  };
  for(let j=0;j<w;j++){
    const k=j/(w-1),ridge=v-sample(k,peak),near=v-sample(k,nearPeak);
    if(ridge<v){
      ink(c,'#334457',u+j,ridge,1,v-ridge);
      if(ridge<v-37)ink(c,STEEL,u+j,ridge,1,Math.min(v-ridge,2+Math.floor(hash2(j,192,f)*5)));
      if(ridge<v-26&&hash2(j,f,192)>.63)ink(c,'#405367',u+j,ridge+6,1,Math.min(8,v-ridge-6));
    }
    if(near<v){ink(c,'#405264',u+j,near,1,v-near);ink(c,STONE,u+j,near,1,2);}
  }
}

/** Narrow, cold runner guide beneath actual moving sled. Hardware
 * studs rest on the true safety chamber floor; never paint a board
 * at the dynamic collision height. */
function sledRail(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number,bed:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='.'.repeat(b-a+1))return;
  for(const tx of [a,b]){
    if(!solid(r,tx,bed))return;
    for(let y=f+1;y<bed;y++)if(!['.','='].includes(at(r,tx,y)??''))return;
  }
  const x=p(a),z=p(b+1),v=p(f)+22;
  for(const tx of [a,b]){
    const u=p(tx+.5);
    post(c,u,v+1,p(bed));
    stroke(c,DARK,u,v+31,u+(tx===a?16:-16),v+2,5);
    stroke(c,IRON,u,v+31,u+(tx===a?16:-16),v+2,3);
    bolt(c,u,v+6);
  }
  stroke(c,DARK,x,v,z-1,v,4);stroke(c,STEEL,x,v,z-1,v);
  stroke(c,IRON,x,v+5,z-1,v+5,2);
}
function trackNative(c:CanvasRenderingContext2D,r:RoomDef):void{
  wear(c,r,1,29,11);vista(c,r,32,48,8);pole(c,r,44,8);
  treads(c,r,10,16,[11,14,17,20,23,26,29,32,35,38,41]);
  wear(c,r,10,18,43);winchStand(c,r,L.control[0],L.control[1]+1);
  sledRail(c,r,L.sled.start[0],L.sled.end[1],L.sled.start[2],L.catch[2]);
  catchNet(c,r,L.net[0],L.net[1],L.net[2]);treads(c,r,L.recovery[0],L.recovery[1],[L.recovery[2]]);
  // True landing slab sits over an open safety underpass. Two narrow
  // timber knees run from its actual underside to the hard bed.
  for(const tx of [41,44]){
    if(solid(r,tx,42)&&solid(r,tx,50)&&[43,44,45,46,47,49].every(y=>at(r,tx,y)==='.')){
      const u=p(tx+.5),top=p(43),bottom=p(50);
      post(c,u,top,bottom);
      stroke(c,DARK,u,bottom-5,u+(tx===41?18:-18),top+4,6);
      stroke(c,WOOD,u,bottom-5,u+(tx===41?18:-18),top+4,3);bolt(c,u,top+6);
    }
  }
  wear(c,r,L.landing[0],L.landing[1],L.landing[2]);pole(c,r,43,40);wear(c,r,51,56,40);pole(c,r,54,40);
}
function rearNative(c:CanvasRenderingContext2D,r:RoomDef):void{
  // Exact new extension only. Existing upper f11 flag deck and old
  // northern spine art/poles remain unaffected.
  treads(c,r,23,27,[16]);treads(c,r,22,25,[13]);
  // New return lip above the old real f16 plank. Its light posts
  // terminate on that connected lower tread, not midair.
  for(const tx of [22,25]){
    if(at(r,tx,13)==='='&&at(r,tx,14)==='.'&&at(r,tx,15)==='.'&&at(r,tx,16)==='='){
      const u=p(tx+.5),v=p(13),bottom=p(16);
      post(c,u,v+5,bottom);stroke(c,DARK,u,bottom-5,u+(tx===22?12:-12),v+5,4);
      stroke(c,HEMP,u,bottom-5,u+(tx===22?12:-12),v+5);bolt(c,u,v+5);
    }
  }
  for(const [a,b,f] of [[28,44,16],[45,62,13],[63,82,16],[83,96,13],[97,118,11]] as const)wear(c,r,a,b,f);
  vista(c,r,30,43,16);vista(c,r,64,80,16);pole(c,r,51,13);pole(c,r,90,13);
  treads(c,r,104,112,[11,14,17,20,23,26,28]);
  wear(c,r,104,118,28);
}
/** New authored section and its exact old reciprocal collar. Preserve
 * prior Rear painter as prefix; no dynamic sled, earned deck or future
 * portal is cached in the background. */
export function pamirTrackArchitecture(room:RoomDef,rearRoom:RoomDef|undefined,trackRoom:RoomDef|undefined,base?:Painter):Painter|undefined{
  const native=isAuthoredPamirTrack(room),rear=isAuthoredWatchRear(room);
  if((!native&&!rear)||!trackLinked(rear?room:rearRoom,native?room:trackRoom))return base;
  return(c,lights)=>{
    if(rear)base?.(c,lights);
    c.save();
    if(native)trackNative(c,room);
    else rearNative(c,room);
    c.restore();
  };
}
