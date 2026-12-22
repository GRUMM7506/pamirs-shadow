import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {previewPassages} from '../world/preview-passages';
import type {RoomDef} from '../world/room';
import {isAuthoredTugaiOxbow,TUGAI_OXBOW_LAYOUT as O} from '../world/tugai-oxbow-route';
import {isAuthoredTugaiPoplars} from '../world/tugai-poplar-route';
import {line} from './bossfx';
import {drawBankReeds,drawTuranga} from './expedition-turanga-shapes';
import type {SceneGlow} from './scenery';

const px=(n:number)=>Math.round(n*TILE);
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const shores=(r:RoomDef,x:number,f:number)=>tile(r,x,f)==='#'&&tile(r,x,f-1)==='.';
export const OXBOW_WATER='#4f7971';
export const OXBOW_BOLT='#857351';
export const OXBOW_WET_SILT='#574d3b';
export const OXBOW_DRY_CLAY='#a18a62';
export const OXBOW_AIR_ROOT='#675b4a';
export const OXBOW_BLIND_BACK='#26251e';
type Brace=readonly [number,number,number,number];
type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;
type Painter=(c:CanvasRenderingContext2D,glows:SceneGlow[])=>void;

// Specific stone sockets, not dashed route arrows or decorative stand-ins for collision.
export const OXBOW_ROOF_ROOTS=[
  [13,2,10,3],[12,5,10,6],[17,8,22,9],[12,11,10,12],
  [18,14,22,15],[12,17,10,18],[12,20,10,21],[20,23,20,26],
] as const;
export const OXBOW_BEND_ROOTS=[
  [28,26,26,28],[42,26,45,O.air[3]+1],[56,26,58,28],
  [63,28,63,30],[73,28,73,30],
  [94,31,92,32],[97,34,92,35],[108,37,113,38],
  [107,40,113,41],[100,43,100,47],[102,46,102,47],
] as const;
export const GROVE_OXBOW_ROOTS=[
  [35,28,33,29],[35,31,33,32],[34,34,32,35],[42,37,45,38],
  [35,40,32,41],[46,43,49,44],[47,46,49,47],[43,49,42,50],
] as const;
export const OXBOW_DRY_BANKS=[
  [21,26,113],[44,26,71],[50,26,53],[58,26,231],[79,30,78],[92,31,126],
] as const;
export const OXBOW_AIR_SILL=[[46,O.air[3]+1],[49,O.air[3]+1]] as const;

function painter(paint:(c:CanvasRenderingContext2D,ink:Ink)=>void):Painter{
  return(c)=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();paint(c,ink);c.restore();
  };
}
function drawRoots(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef,sockets:readonly Brace[]):void{
  for(const [x,f,rock,y] of sockets){
    if(tile(room,x,f)!=='='||tile(room,rock,y)!=='#')continue;
    const ax=px(x+.5),ay=px(f)+4;
    const sx=px(rock+(rock<x?.98:rock>x?.08:.50)),sy=px(y+(y===f?.78:.24));
    const bend=Math.round(ax+(sx-ax)*.35),root=Math.round(ay+(sy-ay)*.58);
    c.fillStyle='#3a3a31';line(c,ax,ay,bend,root,6);line(c,bend,root,sx,sy,5);
    c.fillStyle='#60533d';line(c,ax,ay-1,bend,root-1,2);line(c,bend,root-1,sx,sy-1);
    ink(OXBOW_BOLT,ax-5,ay-2,10,3);
    ink('#514937',sx-2,sy-2,5,4);
  }
}

function paired(grove:RoomDef,oxbow:RoomDef):boolean{
  if(!isAuthoredTugaiPoplars(grove)||!isAuthoredTugaiOxbow(oxbow))return false;
  const open=(gates:string[])=>gates.length===0;
  return previewPassages(grove,oxbow,1,3).some(open)&&previewPassages(oxbow,grove,0,-1).some(open);
}

export function expeditionTugaiOxbowArchitecture(room:RoomDef,grove?:RoomDef):Painter|undefined{
  if(!isAuthoredTugaiOxbow(room))return undefined;
  const entrance=!!grove&&paired(grove,room);
  return painter((c,ink)=>{
    if(entrance)drawRoots(c,ink,room,OXBOW_ROOF_ROOTS);
    drawRoots(c,ink,room,OXBOW_BEND_ROOTS);
    const [l,t,r,b]=O.blind;
    const buried=Array.from({length:b-t+1},(_,i)=>t+i).every(y=>
      Array.from({length:r-l+1},(_,i)=>l+i).every(x=>tile(room,x,y)==='?'));
    if(buried){
      // Keep outdoor sky from making a bright rectangle behind a gradually fading fake skin.
      // This rear silt never extends beyond the actual old pocket or adds a light/locator.
      const bx=px(l),by=px(t),w=px(r-l+1),h=px(b-t+1);
      ink(OXBOW_BLIND_BACK,bx,by,w,h);
      for(let dx=2;dx<w-5;dx++){
        const fringe=5+Math.round(2*Math.sin(dx*.19)+2*Math.sin(dx*.073));
        ink('#302d23',bx+dx,by,1,fringe);
        ink('#2b291f',bx+dx,by+h-fringe,1,fringe);
      }
    }
    for(const [x,f,seed] of OXBOW_DRY_BANKS){
      if(!shores(room,x,f))continue;
      drawBankReeds(c,ink,px(x+.5),px(f),seed);
      ink(OXBOW_DRY_CLAY,px(x)+2,px(f)-2,10,2);
    }
    // Distinct silhouettes frame the actual upper shore and the turn after the wet bay.
    for(const [x,f,seed,scale] of [[23,26,230,.46],[81,30,610,.53]] as const){
      if(shores(room,x,f))drawTuranga(c,px(x+.5),px(f),seed,scale);
    }
    // Darker roots define the lip of the genuine dry refuge, never an effect in open water.
    for(const [x,f] of OXBOW_AIR_SILL){
      if(!shores(room,x,f))continue;
      for(let i=0;i<8;i++){
        const dx=1+Math.floor(hash2(i,x,71)*10),dy=1+Math.floor(hash2(x,i,58)*5);
        ink(OXBOW_AIR_ROOT,px(x)+dx,px(f)-dy,2+i%2,2);
      }
    }
    for(let y=0;y<room.rows.length;y++){
      for(let x=0;x<room.rows[y]!.length;x++){
        if(tile(room,x,y)!=='~'||tile(room,x,y+1)!=='#')continue;
        // Loose silt gathers just below the wet-cell edge. No foam or fake stream on dry steps.
        const h=hash2(x,y,130);
        ink(OXBOW_WET_SILT,px(x)+1+Math.floor(h*8),px(y+1)-3,3+Math.floor(h*3),2);
      }
    }
  });
}

export function expeditionGroveOxbowRoots(grove:RoomDef,oxbow:RoomDef|undefined):Painter|undefined{
  if(!oxbow||!paired(grove,oxbow))return undefined;
  return painter((c,ink)=>drawRoots(c,ink,grove,GROVE_OXBOW_ROOTS));
}

export function expeditionGroveWithOxbowArchitecture(grove:RoomDef,oxbow:RoomDef|undefined,bank:Painter|undefined):Painter|undefined{
  const roots=expeditionGroveOxbowRoots(grove,oxbow);
  return roots?(c,glows)=>{bank?.(c,glows);roots(c,glows);}:undefined;
}

/** Only the real first four tiles of this reciprocal seam; omit the wet bend and far pocket. */
export function expeditionOxbowApron(room:RoomDef,from:RoomDef|undefined,dy:number):Painter|undefined{
  if(!from)return undefined;
  if(dy===-1)return paired(room,from)
    ? painter((c,ink)=>drawRoots(c,ink,room,GROVE_OXBOW_ROOTS.filter(([,f])=>f>=47)))
    : undefined;
  if(dy!==1||!paired(from,room))return undefined;
  return painter((c,ink)=>drawRoots(c,ink,room,OXBOW_ROOF_ROOTS.filter(([,f])=>f<4)));
}
