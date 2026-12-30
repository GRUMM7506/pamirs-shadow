import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {previewPassages} from '../world/preview-passages';
import type {RoomDef} from '../world/room';
import {isAuthoredTugaiDen,TUGAI_DEN_LAYOUT as D} from '../world/tugai-den-route';
import {isAuthoredTugaiPoplars} from '../world/tugai-poplar-route';
import {line} from './bossfx';
import {expeditionTugaiPoplarsArchitecture} from './expedition-tugai-poplars';
import {drawBankReeds,drawTuranga} from './expedition-turanga-shapes';
import type {SceneGlow} from './scenery';

const px=(n:number)=>Math.round(n*TILE);
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const grounded=(r:RoomDef,x:number,f:number)=>tile(r,x,f)==='#'&&tile(r,x,f-1)==='.';
export const DEN_BARK='#524738';
export const DEN_ROOT_RIM='#887659';
export const DEN_CHURN_SILT='#716247';
export const DEN_HOOF_TELL='#c4a578';
type Brace=readonly [number,number,number,number];
type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;
type Painter=(c:CanvasRenderingContext2D,glows:SceneGlow[])=>void;

// The ends of each strand sit on a real board and enter real rock.
export const DEN_FIGHT_ROOTS=[
  [35,12,36,15],[43,12,44,15],[55,12,54,15],[61,12,62,15],[67,12,68,15],
  [76,11,74,13],[71,13,71,15],[78,14,75,14],[83,14,88,15],
  [79,17,75,17],[85,17,88,18],[77,20,75,20],[86,20,88,22],[85,23,88,24],[84,26,88,27],
] as const;
export const GROVE_DEN_ROOTS=[
  [2,25,2,28],[7,25,7,28],
] as const;

function drawKnees(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef,list:readonly Brace[]):void{
  for(const [x,f,r,b] of list) {
    if(tile(room,x,f)!=='='||tile(room,r,b)!=='#')continue;
    const ax=px(x+.5),ay=px(f)+3,bx=px(r+.5),by=px(b+.18);
    const kx=Math.round(ax+(bx-ax)*.6+(r<x?3:-3)),ky=ay+Math.round((by-ay)*.55);
    c.fillStyle='#403d32';line(c,ax,ay,kx,ky,7);line(c,kx,ky,bx,by,6);
    c.fillStyle=DEN_BARK;line(c,ax+1,ay,kx+1,ky,4);line(c,kx+1,ky,bx+1,by,3);
    c.fillStyle=DEN_ROOT_RIM;line(c,ax+2,ay,kx+2,ky,1);
    ink(DEN_ROOT_RIM,ax-5,ay-2,11,3);
  }
}

function denEntry(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef):void{
  for(const [x,seed,size] of [[84,31,.48],[87,72,.63]] as const){
    if(grounded(room,x,11)){
      drawTuranga(c,px(x+.5),px(11),seed,size);
      for(const [dx,w] of [[-10,7],[0,14],[10,4]] as const)ink(DEN_BARK,px(x+.5)+dx,px(11)-2,w,2);
    }
  }
}

export function expeditionTugaiDenArchitecture(room:RoomDef):Painter|undefined{
  if(!isAuthoredTugaiDen(room))return undefined;
  return(c)=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();
    denEntry(c,ink,room);
    drawKnees(c,ink,room,DEN_FIGHT_ROOTS);
    // A worn arena is dark earth, not flowing water, lighting or a directional marker.
    for(let x=33;x<=71;x++)if(grounded(room,x,15)){
      const y=px(15),bx=px(x),h=hash2(x,15,87);
      ink('#5d543e',bx+1,y-2,7+Math.floor(5*h),2);
      if(h>.25)ink(DEN_CHURN_SILT,bx+Math.round(h*7),y-3,3+Math.floor(4*h),1);
      if(h>.72){
        ink('#4d4133',bx+3,y-6,3,2);ink('#514636',bx+8,y-5,3,2);
      }
    }
    for(const [x,seed] of [[35,27],[46,52],[65,19]] as const){
      if(grounded(room,x,15))drawBankReeds(c,ink,px(x+.5),px(15),seed);
    }
    c.restore();
  };
}

function reciprocal(den:RoomDef,grove:RoomDef):boolean{
  if(!isAuthoredTugaiDen(den)||!isAuthoredTugaiPoplars(grove))return false;
  const open=(gates:string[])=>gates.length===0;
  return previewPassages(den,grove,3,0).some(open)&&previewPassages(grove,den,-1,1).some(open);
}

export function expeditionGroveDenRoots(grove:RoomDef,den:RoomDef|undefined):Painter|undefined{
  if(!den||!reciprocal(den,grove))return undefined;
  return(c)=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();
    drawKnees(c,ink,grove,GROVE_DEN_ROOTS);
    // Only dress the live bank, before the old camouflaged cache.
    for(const [x,f,seed] of [[3,25,51],[10,23,43]] as const){
      if(grounded(grove,x,f))drawBankReeds(c,ink,px(x+.5),px(f),seed);
    }
    c.restore();
  };
}

export function expeditionGroveWithDenArchitecture(grove:RoomDef,den:RoomDef|undefined):Painter|undefined{
  const receiving=expeditionGroveDenRoots(grove,den);
  if(!receiving)return undefined;
  const original=expeditionTugaiPoplarsArchitecture(grove);
  return(c,glows)=>{original?.(c,glows);receiving(c,glows);};
}

/** AdjacentCells bakes only the lip without the arena, creatures or pocket. */
export function expeditionDenDoorPreview(room:RoomDef,from:RoomDef|undefined,dx:number):Painter|undefined{
  if(!from)return undefined;
  if(dx===1)return expeditionGroveDenRoots(room,from);
  if(dx!==-1||!reciprocal(room,from))return undefined;
  return(c)=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();denEntry(c,ink,room);c.restore();
  };
}

/** Short, local hoof furrows. Match real attack state, footprint and floor; never plot a route. */
export function paintDenHoofTell(c:CanvasRenderingContext2D,worldX:number,floor:number,facing:number,
  frame:number,camX:number,camY:number,ground:(x:number,y:number)=>boolean):void{
  const f=Math.round(floor/TILE);
  if(f!==D.lane[2]||Math.abs(floor-f*TILE)>2)return;
  const power=Math.max(0,Math.min(frame,35))/35;
  c.save();
  for(const [i,dx] of [13,19,26].entries()){
    const x=worldX+facing*dx;
    if(!ground(Math.floor(x/TILE),f)||!ground(Math.floor((x+3*facing)/TILE),f))continue;
    const ax=Math.round(x-camX),ay=Math.round(floor-camY)-2-i%2;
    c.fillStyle='#786148';c.fillRect(ax-2,ay,6,2);
    c.fillStyle=DEN_HOOF_TELL;c.fillRect(ax-1,ay-1,3,1);
    if(i===0||power>.35+i*.1){
      c.fillStyle='#aa8c63';
      c.fillRect(ax-facing*Math.round(power*7),ay-2-(frame+i*3)%5,2,1);
    }
  }
  c.restore();
}
