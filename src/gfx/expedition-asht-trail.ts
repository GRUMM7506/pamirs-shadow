import {TILE} from '../config';
import {hash2} from '../engine/rng';
import type {RoomDef} from '../world/room';
import {isAuthoredAshtTrail,ASHT_TRAIL_LAYOUT as A} from '../world/asht-trail-route';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

const px=(t:number)=>Math.round(t*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const standing=(r:RoomDef,x:number,f:number)=>at(r,x,f)==='#'&&at(r,x,f-1)==='.';
export const TRAIL_SOCKET='#947449';
export const TRAIL_WOOL='#c9b194';
export const TRAIL_WATTLE='#65513a';
export const TRAIL_REST='#8f7756';
export const TRAIL_SEEDHEAD='#9b9b65';
export const TRAIL_BLIND_BACK='#33281e';
type Brace=readonly [number,number,number,number];
type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;

export const ASHT_TRAIL_BRACES:readonly Brace[]=[
  [151,31,151,33],[162,31,162,32],
  [143,34,147,38],[148,34,149,35],
  [136,37,139,41],[147,37,147,38],
  [130,40,130,43],[142,40,142,41],
];
export const ASHT_TRAIL_DRYSTEMS=[
  [164,28,43],[173,28,132],[149,34,36],[148,38,125],
  [113,43,83],[120,43,701],[136,43,625],
] as const;

function knees(c:CanvasRenderingContext2D,ink:Ink,r:RoomDef):void{
  for(const [x,f,a,b] of ASHT_TRAIL_BRACES) {
    if(at(r,x,f)!=='='||at(r,a,b)!=='#')continue;
    const ax=px(x+.5),ay=px(f)+4,bx=px(a+(a<x?.98:a>x?.12:.54)),by=px(b+(b===f?.80:.24));
    const kx=Math.round(ax+(bx-ax)*.47),ky=Math.round(ay+(by-ay)*.64);
    c.fillStyle='#44392e';line(c,ax,ay,kx,ky,7);line(c,kx,ky,bx,by,6);
    c.fillStyle='#785f42';line(c,ax+1,ay-1,kx+1,ky-1,2);line(c,kx+1,ky-1,bx+1,by-1,1);
    ink(TRAIL_SOCKET,ax-6,ay-2,12,3);
    ink('#5e4c39',bx-3,by-2,7,4);
  }
}

/** Sparse branch forks and leaves, not silhouette blocks or fake ledges. */
function shrub(c:CanvasRenderingContext2D,ink:Ink,x:number,y:number,seed:number):void{
  for(let b=-2;b<=2;b++){
    const length=7+Math.round(hash2(seed,b,132)*10),lean=b*5+Math.round(hash2(seed,b,17)*3);
    c.fillStyle=b%2?'#6a6340':'#7b6b42';
    line(c,x+b,y,x+lean,y-length);
    const lx=x+Math.round(lean*.68),ly=y-Math.round(length*.70);
    line(c,lx,ly,lx+(b<0?-4:4),ly-3);
    for(const [i,dx] of [-2,1,3].entries()){
      const hop=Math.round(hash2(i,seed+b,382)*3);
      ink(i%2?TRAIL_SEEDHEAD:'#758051',x+lean+dx,y-length-hop,2+i%2,1);
    }
  }
  ink('#67533c',x-5,y-1,10,2);
}

/** Grounded contours of an old seat and spare rope, distinguishable from the working fold. */
function rest(c:CanvasRenderingContext2D,ink:Ink,r:RoomDef,x:number,f:number):void{
  if(!standing(r,x-1,f)||!standing(r,x+1,f))return;
  const cx=px(x+.5),cy=px(f);
  for(const [dx,dy,w] of [[-19,-8,11],[-11,-11,15],[1,-10,16],[8,-7,12]] as const){
    ink('#64513c',cx+dx,cy+dy,w,-dy);
    ink(TRAIL_REST,cx+dx+1,cy+dy,w-2,1);
  }
  c.fillStyle='#a38a63';
  line(c,cx-10,cy-11,cx+4,cy-11,2);line(c,cx+4,cy-11,cx+8,cy-6,2);
  ink('#736147',cx+7,cy-6,4,3);
}

function wovenFold(c:CanvasRenderingContext2D,ink:Ink,r:RoomDef,l:number,u:number,f:number):void{
  if(!standing(r,l,f)||!standing(r,u,f))return;
  const sx=px(l+.5),ex=px(u+.5),y=px(f);
  for(let k=0;k<4;k++){
    const x=Math.round(sx+(ex-sx)*k/3),w=k%2?4:5;
    ink('#56422e',x-1,y-24-k%2,w,24+k%2);
    ink('#a18053',x,y-23,1,19);
    ink('#92815a',x-2,y-15,7,2);
  }
  for(const [i,h] of [14,11,8].entries()){
    c.fillStyle=i===1?'#85684a':TRAIL_WATTLE;
    line(c,sx+2,y-h,ex,y-h-i%2,2);
    for(let x=sx+6;x<ex-6;x+=7)ink('#a2865b',x,y-h+(i%2),2,1);
  }
  for(let n=0;n<4;n++){
    const x=sx+8+n*3,dy=Math.floor(hash2(n,l,132)*3);
    ink(TRAIL_WOOL,x,y-15-dy,3,1);ink('#9f8768',x,y-14-dy,2,2);
  }
}

export function expeditionAshtTrailArchitecture(room:RoomDef){
  if(!isAuthoredAshtTrail(room))return undefined;
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();
    knees(c,ink,room);
    const [l,t,r,b]=A.veil;
    if(Array.from({length:b-t+1},(_,i)=>t+i).every(y=>
      Array.from({length:r-l+1},(_,i)=>l+i).every(x=>at(room,x,y)==='?'))){
      // A dim earth layer only directly behind the real false face. Nothing exists on the Pier side.
      const x=px(l),y=px(t),w=px(r-l+1),h=px(b-t+1);
      ink(TRAIL_BLIND_BACK,x,y,w,h);
      for(let i=0;i<27;i++){
        const dx=2+Math.floor(hash2(i,l,132)*(w-8)),dy=2+Math.floor(hash2(i,r,132)*(h-5));
        ink(i%2?'#3b2d21':'#372a20',x+dx,y+dy,2+i%3,1);
      }
    }
    for(const [x,f,seed] of ASHT_TRAIL_DRYSTEMS){
      if(standing(room,x,f))shrub(c,ink,px(x+.5),px(f),seed);
    }
    wovenFold(c,ink,room,164,167,28);
    wovenFold(c,ink,room,126,130,43);
    if(standing(room,129,43)){
      // A worn, open sorting basket beside the fold, not a closed loot chest.
      const x=px(129.5),y=px(43);
      ink('#544434',x-8,y-7,16,2);ink(TRAIL_WATTLE,x-6,y-5,12,5);
      ink('#9a7d58',x-6,y-5,12,1);ink('#846b50',x-5,y-3,11,1);
      ink('#b49a7e',x-4,y-8,7,2);
    }
    rest(c,ink,room,171,28);
    c.restore();
  };
}
