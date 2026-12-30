import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {previewPassages} from '../world/preview-passages';
import type {RoomDef} from '../world/room';
import {isAuthoredTugaiHeart,TUGAI_HEART_LAYOUT as H} from '../world/tugai-heart-route';
import {isAuthoredTugaiOxbow} from '../world/tugai-oxbow-route';
import {line} from './bossfx';
import {drawBankReeds,drawTuranga} from './expedition-turanga-shapes';
import type {SceneGlow} from './scenery';

const px=(n:number)=>Math.round(n*TILE);
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const bank=(r:RoomDef,x:number,f:number)=>tile(r,x,f)==='#'&&tile(r,x,f-1)==='.';
export const HEART_WATER='#486f67';
export const HEART_ROOT_PIN='#8b795f';
export const HEART_DRY_LIP='#a59a75';
export const HEART_WET_MARL='#635c45';
export const HEART_LUNGE_TELL='#d4c294';
export const HEART_BLIND_BACK='#26251e';
type Brace=readonly [number,number,number,number];
type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;
type Painter=(c:CanvasRenderingContext2D,glows:SceneGlow[])=>void;

export const HEART_ROOTS=[
  [49,13,47,14],[55,13,54,14],
  [63,12,63,15],[70,12,67,15],[77,12,77,15],[84,12,84,15],
  [69,14,68,15],[76,14,77,15],
  [122,15,120,17],[122,18,120,19],[123,21,120,22],
  [124,24,120,25],[125,27,125,29],
] as const;
export const HEART_OXBOW_BRACES=[
  [92,28,92,31],[99,28,99,21],[111,28,112,28],
] as const;
export const HEART_DRY_BANKS=[
  [58,15,47],[62,15,79],[68,15,19],[77,15,36],[89,15,245],[94,15,284],
] as const;

function layer(paint:(c:CanvasRenderingContext2D,ink:Ink)=>void):Painter{
  return(c)=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();paint(c,ink);c.restore();
  };
}
function roots(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef,braces:readonly Brace[]):void{
  for(const [x,f,s,b] of braces){
    if(tile(room,x,f)!=='='||tile(room,s,b)!=='#')continue;
    const ax=px(x+.5),ay=px(f)+3,bx=px(s+(s<x?.97:s>x?.10:.50)),by=px(b+(b===f?.84:.29));
    const midX=Math.round((ax+bx)*.5)+(s<x?3:-2),midY=Math.round((ay+by)*.5)+2;
    c.fillStyle='#363934';line(c,ax,ay,midX,midY,6);line(c,midX,midY,bx,by,5);
    c.fillStyle='#675a45';line(c,ax+1,ay,midX+1,midY,2);line(c,midX+1,midY,bx+1,by,1);
    ink(HEART_ROOT_PIN,ax-6,ay-2,12,3);
    ink('#625d4c',bx-3,by-2,6,4);
  }
}
function entry(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef):void{
  for(const [x,seed,scale] of [[2,168,.38],[12,54,.54],[31,89,.48]] as const){
    if(!bank(room,x,11))continue;
    drawTuranga(c,px(x+.5),px(11),seed,scale);
    ink(HEART_DRY_LIP,px(x)+3,px(11)-2,10,2);
  }
}

export function expeditionTugaiHeartArchitecture(room:RoomDef):Painter|undefined{
  if(!isAuthoredTugaiHeart(room))return undefined;
  return layer((c,ink)=>{
    entry(c,ink,room);
    roots(c,ink,room,HEART_ROOTS);
    const [l,t,r,b]=H.blind;
    if(Array.from({length:b-t+1},(_,i)=>t+i).every(y=>
      Array.from({length:r-l+1},(_,i)=>l+i).every(x=>tile(room,x,y)==='?'))){
      // A matte rear surface behind the exact false skin only, never a light or landmark.
      const x=px(l),y=px(t),w=px(r-l+1),h=px(b-t+1);
      ink(HEART_BLIND_BACK,x,y,w,h);
      for(let i=0;i<39;i++){
        const a=2+Math.floor(hash2(i,7,131)*(w-8)),d=3+Math.floor(hash2(i,13,131)*(h-7));
        ink(i%2?'#2e2a22':'#29281f',x+a,y+d,2+i%4,1);
      }
    }
    for(const [x,f,seed] of HEART_DRY_BANKS){
      if(!bank(room,x,f))continue;
      drawBankReeds(c,ink,px(x+.5),px(f),seed);
      ink(HEART_DRY_LIP,px(x)+2,px(f)-2,11,2);
    }
    // Pale seams stop at the actual bank: below them only wet cells can carry marl.
    for(let x=0;x<room.rows[0]!.length;x++)for(let y=0;y<room.rows.length-1;y++){
      if(tile(room,x,y)!=='~'||tile(room,x,y+1)!=='#')continue;
      const h=hash2(x,y,131);
      ink(HEART_WET_MARL,px(x)+2+Math.floor(h*7),px(y+1)-4,3+Math.floor(h*3),2);
    }
  });
}

function linked(oxbow:RoomDef,heart:RoomDef):boolean{
  if(!isAuthoredTugaiOxbow(oxbow)||!isAuthoredTugaiHeart(heart))return false;
  const open=(gates:string[])=>gates.length===0;
  return previewPassages(oxbow,heart,4,1).some(open)&&previewPassages(heart,oxbow,-1,0).some(open);
}
function oxbowDryApron(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef):void{
  if(!bank(room,116,28))return;
  drawBankReeds(c,ink,px(116.5),px(28),110);
  ink(HEART_DRY_LIP,px(116)+2,px(28)-2,11,2);
}
export function expeditionOxbowHeartCrown(oxbow:RoomDef,heart:RoomDef|undefined,existing:Painter|undefined):Painter|undefined{
  if(!heart||!linked(oxbow,heart))return existing;
  const lip=layer((c,ink)=>{roots(c,ink,oxbow,HEART_OXBOW_BRACES);oxbowDryApron(c,ink,oxbow);});
  return(c,glows)=>{existing?.(c,glows);lip(c,glows);};
}

/** Only the paired dry seam apron; never the interior pool or either old cache. */
export function expeditionHeartApron(room:RoomDef,from:RoomDef|undefined,dx:number):Painter|undefined{
  if(!from)return undefined;
  if(dx===1&&linked(from,room))return layer((c,ink)=>entry(c,ink,room));
  if(dx===-1&&linked(room,from))return layer((c,ink)=>{
    oxbowDryApron(c,ink,room);
  });
}

/** Paint only the lunge's actual approach, at its committed location; no arrow or player guidance. */
export function drawHeartLungeTell(c:CanvasRenderingContext2D,sx:number,sy:number,dx:number,
  t:number,camX:number,camY:number,clear:(x:number,y:number)=>boolean):void{
  const q=Math.max(0,Math.min(1,t/34));
  c.save();
  for(let i=0;i<7;i++){
    const x=sx+dx*(11+i*3),y=sy+5+Math.round((i-3)*(i-3)*.42);
    if(!clear(x,y)||!clear(x+1,y))break;
    c.fillStyle=i%3===0&&q>.42?HEART_LUNGE_TELL:'#98876b';
    if(q>.35||i%2===0)c.fillRect(Math.round(x-camX),Math.round(y-camY),i%2===0?2:1,1);
  }
  c.restore();
}
