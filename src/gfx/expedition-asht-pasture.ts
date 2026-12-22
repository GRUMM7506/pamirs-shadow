import {TILE} from '../config';
import {hash2} from '../engine/rng';
import type {RoomDef} from '../world/room';
import {isAuthoredAshtPasture,ASHT_PASTURE_LAYOUT as P} from '../world/asht-pasture-route';
import {isAuthoredAshtTrail} from '../world/asht-trail-route';
import {line} from './bossfx';
import {drawOrchardKnees,ORCHARD_SPUR_KNEES} from './expedition-asht-orchard';
import type {SceneGlow} from './scenery';

const px=(t:number)=>Math.round(t*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const grounded=(r:RoomDef,x:number,f:number)=>at(r,x,f)==='#'&&at(r,x,f-1)==='.';
export const PASTURE_PIN='#8b744e';
export const PASTURE_TUFT='#998f60';
export const PASTURE_CLAY='#9d8059';
export const PASTURE_FELT='#a28969';
export const PASTURE_LIP='#ad946e';
export const PASTURE_HOOF_TELL='#d5b383';
export const PASTURE_POCKET_BACK='#33281e';
type Brace=readonly [number,number,number,number];
type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;
type Painter=(c:CanvasRenderingContext2D,glows:SceneGlow[])=>void;

export const PASTURE_ROCK_BRACES:readonly Brace[]=[
  [89,28,89,31],[95,28,95,31],
  [37,25,33,27],[47,25,48,28],
  [108,31,110,32],[108,34,110,35],[108,37,110,38],[108,40,110,41],[108,43,110,44],
];
export const PASTURE_GRASS_EDGE=[
  [39,31,23],[48,28,119],[66,28,612],[73,28,794],[114,28,132],
] as const;
export const TRAIL_ROCK_LANDINGS=[
  [2,28,18],[16,28,141],[32,31,39],[52,29,181],
  [69,26,24],[86,28,118],[93,31,17],[97,34,135],[105,40,12],[110,43,633],
] as const;

function layer(paint:(c:CanvasRenderingContext2D,ink:Ink)=>void):Painter{
  return(c)=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();paint(c,ink);c.restore();
  };
}

function braces(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef,sites:readonly Brace[]):void{
  for(const [x,f,a,b] of sites){
    if(at(room,x,f)!=='='||at(room,a,b)!=='#')continue;
    const ax=px(x+.5),ay=px(f)+4,bx=px(a+(a<x?.97:a>x?.09:.54)),by=px(b+(b===f?.8:.33));
    const mx=Math.round(ax+(bx-ax)*.43),my=Math.round(ay+(by-ay)*.55);
    c.fillStyle='#463b2d';line(c,ax,ay,mx,my,6);line(c,mx,my,bx,by,5);
    c.fillStyle='#706046';line(c,ax+1,ay-1,mx+1,my-1,2);line(c,mx+1,my-1,bx+1,by-1,1);
    ink(PASTURE_PIN,ax-5,ay-2,10,3);
    ink('#60503b',bx-2,by-1,5,4);
  }
}

function tussock(c:CanvasRenderingContext2D,ink:Ink,x:number,y:number,seed:number):void{
  for(let i=-3;i<=3;i++){
    const h=5+Math.round(hash2(seed,i,133)*10),dx=i*3+Math.round(hash2(i,seed,42)*4);
    c.fillStyle=i%2?'#676848':'#7d7c4d';
    line(c,x+i*2,y,x+dx,y-h);
    if(i%2)ink(PASTURE_TUFT,x+dx-1,y-h-1,3,2);
  }
}

function earthenLip(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef,x:number,f:number,seed:number):void{
  if(!grounded(room,x,f))return;
  const cx=px(x+.5),y=px(f);
  tussock(c,ink,cx,y,seed);
  for(const [i,k] of [-6,-2,3,6].entries()){
    ink(i%2?PASTURE_LIP:'#826747',cx+k,y-i%2-2,3,1);
  }
}

function flockBank(c:CanvasRenderingContext2D,ink:Ink,room:RoomDef,l:number,r:number,f:number):void{
  if(!grounded(room,l,f)||!grounded(room,r,f))return;
  const lx=px(l+.5),rx=px(r+.5),y=px(f);
  // A low work rail with rolled felt and a stake lashing, not a fence collision or a doorway.
  for(const [x,h] of [[lx,20],[rx,17]] as const){
    ink('#584633',x-2,y-h,5,h);
    ink('#8b6b49',x-1,y-h+2,2,h-4);
    ink('#9d8c66',x-3,y-13,7,2);
  }
  c.fillStyle='#79634b';line(c,lx,y-13,rx,y-11,3);
  for(let x=lx+7;x<rx-5;x+=8){
    ink('#6b5b42',x,y-10,2,3);
    ink('#9f7f56',x+2,y-12,2,1);
  }
  const x=lx+13;
  for(let i=0;i<16;i++)ink(i%4?PASTURE_FELT:'#8c7358',x+i,y-16+i%3,1,7-i%3);
  ink('#b49a78',x+1,y-16,12,1);
}

export function expeditionAshtPastureArchitecture(room:RoomDef):Painter|undefined{
  if(!isAuthoredAshtPasture(room))return undefined;
  return layer((c,ink)=>{
    braces(c,ink,room,PASTURE_ROCK_BRACES);
    if(at(room,43,0)==='.')drawOrchardKnees(c,room,ORCHARD_SPUR_KNEES);
    earthenLip(c,ink,room,117,28,29);
    for(const [x,f,seed] of PASTURE_GRASS_EDGE)earthenLip(c,ink,room,x,f,seed);
    flockBank(c,ink,room,55,61,28);
    // The natural mark is on hard dry soil; empty air never acquires a drawn path.
    for(let x=78;x<=107;x++){
      if(!grounded(room,x,31))continue;
      const a=hash2(x,31,133),y=px(31),xx=px(x)+3+Math.floor(a*5);
      ink('#72593f',xx,y-2,7,1);
      if(a>.30)ink(PASTURE_CLAY,xx+1,y-3,Math.round(2+a*3),1);
    }
    const [l,t,r,b]=P.blind;
    if(Array.from({length:b-t+1},(_,i)=>t+i).every(y=>
      Array.from({length:r-l+1},(_,i)=>l+i).every(x=>at(room,x,y)==='?'))){
      const x=px(l),y=px(t),w=px(r-l+1),h=px(b-t+1);
      ink(PASTURE_POCKET_BACK,x,y,w,h);
      for(let i=0;i<33;i++){
        const dx=2+Math.floor(hash2(i,l,133)*(w-8)),dy=2+Math.floor(hash2(i,r,133)*(h-5));
        ink(i%3?'#3b2d21':'#382b22',x+dx,y+dy,2+i%4,1);
      }
    }
  });
}

function sameLip(trail:RoomDef,pasture:RoomDef):boolean{
  if(!isAuthoredAshtTrail(trail)||!isAuthoredAshtPasture(pasture)||!trail.secret||!pasture.secret||
    trail.y!==pasture.y||trail.x!==pasture.x+pasture.w)return false;
  return [23,24,25,26,27].every(y=>at(trail,0,y)==='.'&&at(pasture,119,y)==='.');
}

/** Merely permits a scene preview of the ordinary post-discovery door. The map and public seam logic stay secret. */
export function isAshtPasturePreviewPair(from:RoomDef,to:RoomDef,i:number,j:number):boolean{
  if(j!==1)return false;
  return i===-1?sameLip(from,to):i===4?sameLip(to,from):false;
}
export function expeditionAshtTrailPastureBank(trail:RoomDef,pasture:RoomDef|undefined,prior:Painter|undefined):Painter|undefined{
  if(!pasture||!sameLip(trail,pasture))return prior;
  const connected=layer((c,ink)=>{
    for(const [x,f,seed] of TRAIL_ROCK_LANDINGS){
      if(at(trail,x,f+1)==='#')earthenLip(c,ink,trail,x,f,seed);
    }
  });
  return(c,glows)=>{prior?.(c,glows);connected(c,glows);};
}
export function expeditionPastureTrailApron(room:RoomDef,from:RoomDef|undefined,dx:number):Painter|undefined{
  if(!from)return undefined;
  if(dx===-1&&sameLip(from,room))return layer((c,ink)=>earthenLip(c,ink,room,117,28,29));
  if(dx===1&&sameLip(room,from))return layer((c,ink)=>earthenLip(c,ink,room,2,28,18));
}

/** Close to the actual ram hoof, only on the real dry lane and before impact. */
export function drawPastureHoofTell(c:CanvasRenderingContext2D,x:number,feet:number,worldX:number,worldFeet:number,
  dir:number,frame:number,isDryAt:(x:number,y:number)=>boolean):void{
  const strength=Math.max(0,Math.min(1,frame/34));
  c.save();
  for(let i=0;i<4;i++){
    const dx=dir*(5+i*4);
    if(!isDryAt(worldX+dx,worldFeet)||!isDryAt(worldX+dx+2,worldFeet))break;
    const y=Math.round(feet)-2-i%2;
    c.fillStyle='#886b4d';c.fillRect(Math.round(x+dx)-1,y,4,1);
    if(i<2||strength>.46){
      c.fillStyle=PASTURE_HOOF_TELL;
      c.fillRect(Math.round(x+dx),y-1,2,1);
    }
  }
  c.restore();
}
