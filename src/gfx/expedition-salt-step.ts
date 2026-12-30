import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {saltStepLinked} from '../story/expedition-salt-step-route';
import {isAuthoredBrokenSpur} from '../world/expedition-broken-spur';
import {isAuthoredWaterlineRock} from '../world/expedition-waterline-rock';
import {STEP_LAYOUT as S,isAuthoredSaltStep} from '../world/salt-step-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
type Span=readonly [number,number,number];
const DARK='#484741', LIME='#a49b89', SALT='#ded9c2', ROUGH='#9a8e76';
const SEAM='#5e625f', WOOD='#77644d', SAND='#b19976', BOLT='#c7ab80';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const dry=(r:RoomDef,x:number,f:number)=>at(r,x,f)==='#'&&at(r,x,f-1)==='.';

function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),h);
}
function rail(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}

function saltLip(c:CanvasRenderingContext2D,r:RoomDef,[l,h,f]:Span,glazed=false):void{
  for(let x=l;x<=h;x++){
    // Ice drag is implied only where the real raw surface is slick. A
    // reshaped marker or fake wall must never inherit this pale cue.
    if(glazed?(at(r,x,f)!=='I'||at(r,x,f-1)!=='.'):!dry(r,x,f))continue;
    const u=px(x),y=px(f),s=hash2(x,f,167);
    if(glazed){
      ink(c,'#929d91',u,y-3,TILE,3);
      ink(c,SALT,u,y-2,TILE,1);
      if(s>.22)ink(c,'#c7d1bf',u+2+Math.floor(s*3),y-3,9);
    }else{
      ink(c,SEAM,u+1,y-2,14,2);
      ink(c,ROUGH,u+2+Math.floor(s*4),y-2,8,1);
      for(let i=0;i<3;i++){
        const k=hash2(x,i,44),dx=2+Math.floor(k*11);
        ink(c,i===0?LIME:ROUGH,u+dx,y-3-Math.floor(k*2),1+i%2);
      }
    }
  }
}

function exposedSeam(c:CanvasRenderingContext2D,r:RoomDef,x:number,top:number,bottom:number,d:1|-1):void{
  for(let y=top;y<=bottom;y++){
    if(at(r,x,y)!=='#'||at(r,x+d,y)!=='.')continue;
    const u=px(x+(d>0?1:0)),v=px(y),s=hash2(x,y,168);
    ink(c,SEAM,d>0?u:u-2,v+1,2,14);
    ink(c,LIME,d>0?u:u-1,v+2,1,9+Math.floor(s*4));
    if(s>.58)ink(c,SALT,d>0?u:u-1,v+4,1,3);
  }
}

function saltVein(c:CanvasRenderingContext2D,r:RoomDef,from:number,to:number,roof:number):void{
  for(let x=from;x<=to;x++){
    if(at(r,x,roof)!=='#'||at(r,x,roof+1)!=='.')continue;
    const u=px(x),v=px(roof+1),s=hash2(x,roof,167);
    // Tiny ragged laminae against the contiguous ceiling of the bench
    // recess. Not a door outline, glyph, indicator or painted platform.
    ink(c,SEAM,u,v,16,4+Math.floor(s*4));
    ink(c,LIME,u+1,v+2,14,1);
    ink(c,'#bcb5a4',u+4,v+4,8,1);
    if(s>.46)ink(c,SALT,u+6,v+6,3,1);
  }
}

function loadRest(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(![tx-1,tx,tx+1].every(a=>dry(r,a,f)))return;
  const x=px(tx+.5),y=px(f);
  // A low, battered load rest on dry ground, with bare grit rather than
  // a note, quest symbol or an object resembling the hidden reward.
  ink(c,DARK,x-18,y-3,36,3);
  for(let i=0;i<8;i++){
    const a=i<3?3-i:1;
    ink(c,i%3===0?SEAM:ROUGH,x-17+a,y-10+i,35-2*a);
    if(i===6)ink(c,DARK,x-12,y-10+i,18);
  }
  ink(c,LIME,x-12,y-10,21);
  ink(c,SAND,x+6,y-8,8);
  rail(c,ROUGH,x-17,y-2,x-23,y-1);
}

function heel(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,sx:number,sy:number):boolean{
  if(at(r,x,f)!=='='||at(r,sx,sy)!=='#')return false;
  const u=px(x+.5),v=px(f)+4,a=px(sx+(sx<x?.94:.06)),b=px(sy)+(sy>f&&at(r,sx,sy-1)==='.'?-5:5);
  rail(c,DARK,u,v,a,b,4);rail(c,WOOD,u,v-1,a,b-1,2);
  ink(c,SEAM,u-4,v-1,9,4);
  ink(c,BOLT,u-1,v,2);
  return true;
}
function cheeks(c:CanvasRenderingContext2D,r:RoomDef,[l,h]:readonly [number,number],rows:readonly number[]):void{
  for(const f of rows)for(const [x,d] of [[l,-1],[h,1]] as const)
    for(const a of [0,-1,1])if(heel(c,r,x,f,x+d,f+a))break;
}
function stile(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number,f:number,rows:readonly number[]):void{
  if(at(r,x,y)!=='='||at(r,x,f)!=='#')return;
  const u=px(x+.5),v=px(y)+4,base=px(f);
  ink(c,DARK,u-4,v,9,base-v);
  ink(c,WOOD,u-3,v+1,7,base-v-1);
  ink(c,SAND,u-1,v+2,2,base-v-3);
  for(let a=v+8;a<base-5;a+=10)ink(c,DARK,u-3,a,7);
  for(const f0 of rows)if(at(r,x,f0)==='='){
    ink(c,SEAM,u-5,px(f0)+3,11,5);
    ink(c,WOOD,u-4,px(f0)+4,9,2);
    ink(c,BOLT,u-2,px(f0)+5,4);
  }
  ink(c,DARK,u-5,base-3,11,3);
  ink(c,SAND,u-3,base-2,7);
}

function saltRestKnee(c:CanvasRenderingContext2D,r:RoomDef,x:number,lip:number,bed:number):void{
  const tile=at(r,x,lip);
  if((tile!=='#'&&tile!=='I')||!dry(r,x,bed))return;
  for(let y=lip+1;y<bed;y++)if(at(r,x,y)!=='.')return;
  const u=px(x+.5),top=px(lip+1),floor=px(bed);
  // A rear brace across the empty backdrop, not a new walkable rail.
  // Keep the deliberately open x12 and x28 drop columns free.
  ink(c,DARK,u-3,top,7,floor-top);
  ink(c,WOOD,u-2,top+1,5,floor-top-2);
  ink(c,SAND,u-1,top+3,1,floor-top-5);
  for(const d of [-1,1] as const)rail(c,WOOD,u+d*8,top+1,u,top+14,3);
  ink(c,SEAM,u-6,top,13,4);
  ink(c,DARK,u-5,floor-3,11,3);
  ink(c,WOOD,u-4,floor-2,9);
}

function rockSuspension(c:CanvasRenderingContext2D,r:RoomDef,[l,h]:readonly [number,number],rows:readonly [number,number],roof:number):void{
  const [a,b]=rows;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    // The old Rock landing is itself a board, not a stone footing.
    // Hang the new treads from the real sides of the upper throat instead.
    if(!heel(c,r,x,a,x+d,roof)||at(r,x,b)!=='=')continue;
    const u=px(x+.5),v=px(a)+4,z=px(b)+7;
    ink(c,DARK,u-3,v,7,z-v);
    ink(c,WOOD,u-2,v,5,z-v-1);
    ink(c,SAND,u-1,v+2,1,z-v-3);
    ink(c,SEAM,u-4,px(b)+3,9,4);
    ink(c,BOLT,u-1,px(b)+4,2);
  }
}

function galleryPost(c:CanvasRenderingContext2D,r:RoomDef,x:number,roof:number,f:number):void{
  if(at(r,x,roof)!=='#'||!dry(r,x,f))return;
  for(let y=roof+1;y<f;y++)if(at(r,x,y)!=='.')return;
  const a=px(x+.5),top=px(roof+1),v=px(f);
  ink(c,DARK,a-3,top,7,v-top);
  ink(c,WOOD,a-2,top+2,5,v-top-5);
  ink(c,SAND,a-1,top+4,1,v-top-7);
  for(let y=top+12;y<v-8;y+=14)ink(c,SEAM,a-3,y,7,2);
  ink(c,WOOD,a-7,top,15,5);
  ink(c,BOLT,a-5,top+1,11);
  ink(c,WOOD,a-5,v-3,11,3);
}

interface Neighbors{rock?:RoomDef;spur?:RoomDef}

/** Author-only real mineral edges and supports. The study plaque and all
 * game state are actor-only; the unbuilt Satchel never receives a cue. */
export function saltStepArchitecture(room:RoomDef,stepRoom:RoomDef|undefined,neighbors:Neighbors,
  base?:Painter):Painter|undefined{
  const native=isAuthoredSaltStep(room),step=native?room:stepRoom;
  const rock=isAuthoredWaterlineRock(room)?room:neighbors.rock;
  const spur=isAuthoredBrokenSpur(room)?room:neighbors.spur;
  const lower=saltStepLinked(step,rock,'rock'),east=saltStepLinked(step,spur,'spur');
  const rockSide=lower&&room===rock,spurSide=east&&room===spur;
  if(!native&&!rockSide&&!spurSide)return base;
  return(c,lights)=>{
    if(!native)base?.(c,lights);
    c.save();
    if(native){
      saltLip(c,room,S.rough);
      saltLip(c,room,S.slick,true);
      saltVein(c,room,11,27,36);
      loadRest(c,room,17,S.rough[2]);
      saltLip(c,room,S.catch);
      saltRestKnee(c,room,S.rough[0]+3,S.rough[2],S.catch[2]);
      saltRestKnee(c,room,S.slick[0]+4,S.slick[2],S.catch[2]);
      const [eastFoot,eastDeck]=S.approach;
      cheeks(c,room,[eastFoot,eastFoot+2],[eastDeck]);
      const [l,r,f]=S.saltFoot;
      cheeks(c,room,[l,r],[f]);
      stile(c,room,r,f,S.catch[2],[f]);
      saltLip(c,room,S.travel.bank);
      galleryPost(c,room,66,39,S.travel.bank[2]);
      if(lower)cheeks(c,room,S.travel.shaft,S.travel.treads);
    }
    if(rockSide){
      const [l,h]=S.rock.rock,[,,h2,b]=S.rock.shaft;
      const [upper,a,z]=S.rock.catchTreads;
      exposedSeam(c,room,l-1,S.rock.shaft[1],b,1);
      exposedSeam(c,room,h2+1,S.rock.shaft[1],b,-1);
      cheeks(c,room,[l,h],[upper]);
      rockSuspension(c,room,[l,h],[a,z],S.rock.jambs[3]);
    }
    if(spurSide){
      const [a,top,,last]=S.spur.collar;
      const floor=last+1;
      galleryPost(c,room,a+1,top-1,floor);
      galleryPost(c,room,33,top-1,floor);
      saltLip(c,room,[a,39,floor]);
    }
    c.restore();
  };
}
