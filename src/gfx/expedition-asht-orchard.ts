import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {isAuthoredAshtOrchard} from '../world/asht-orchard-route';
import {isAuthoredAshtPasture} from '../world/asht-pasture-route';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {line} from './bossfx';

type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;
type Paint=(c:CanvasRenderingContext2D)=>void;
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const q=(v:number)=>Math.round(v*TILE);
const canRoot=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='#'&&at(r,x,y-1)==='.';
const render=(draw:(c:CanvasRenderingContext2D,ink:Ink)=>void):Paint=>c=>{
  c.save();
  const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  draw(c,ink);c.restore();
};

export const ORCHARD_ROOT='#654331';
export const ORCHARD_FRUIT='#d78a4d';
export const ORCHARD_MATTE='#30271f';
export const ORCHARD_TRAY='#a7784e';
export const ORCHARD_BRACE_PIN='#987955';
export type StoneKnee=readonly [number,number,number,number];
export const ORCHARD_KNEES:readonly StoneKnee[]=[
  [16,49,19,50],[23,46,27,45],[26,43,28,44],[48,40,56,41],
  [51,37,55,38],[37,34,32,35],[51,31,55,32],[37,28,32,29],[51,25,55,26],
  [37,22,32,23],[51,19,55,20],[37,16,32,17],[64,11,65,14],
];
export const ORCHARD_SPUR_KNEES:readonly StoneKnee[]=[
  [46,2,50,3],[47,4,50,4],[42,7,38,4],[42,10,42,11],
  [51,13,55,14],[39,16,35,17],[52,19,55,19],[38,22,34,23],
];

export function drawOrchardKnees(c:CanvasRenderingContext2D,r:RoomDef,knees:readonly StoneKnee[]):void{
  for(const [x,f,kx,ky] of knees){
    if(at(r,x,f)!=='='||at(r,kx,ky)!=='#')continue;
    const sx=q(x+.5),sy=q(f)+5,ex=q(kx+(kx<x?.93:kx>x?.06:.5)),ey=q(ky)+7;
    const mx=Math.round(sx+(ex-sx)*.26),my=sy+Math.sign(ey-sy)*Math.min(11,Math.abs(ey-sy));
    c.fillStyle='#513e30';line(c,sx-2,sy,mx-2,my,5);line(c,mx-2,my,ex-2,ey,5);
    c.fillStyle='#796148';line(c,sx,sy,mx,my,2);line(c,mx,my,ex,ey,2);
    c.fillStyle=ORCHARD_BRACE_PIN;c.fillRect(sx-5,sy-3,10,3);
    c.fillStyle='#6f563f';c.fillRect(ex-3,ey-2,6,4);
  }
}

function tree(c:CanvasRenderingContext2D,ink:Ink,r:RoomDef,x:number,f:number,variant:number):void{
  if(!canRoot(r,x,f))return;
  const cx=q(x+.5),feet=q(f),mirror=variant%2?-1:1;
  const boughs=[[-14,-41,15,10],[7,-48,18,13],[22,-37,12,9],[-24,-36,9,8]] as const;
  c.fillStyle=ORCHARD_ROOT;
  line(c,cx-2,feet-4,cx+mirror*1,feet-28,6);
  line(c,cx-1,feet-19,cx+mirror*8,feet-41,4);
  line(c,cx-1,feet-22,cx-mirror*15,feet-39,3);
  line(c,cx,feet-18,cx+mirror*23,feet-34,3);
  ink(ORCHARD_ROOT,cx-9,feet-2,19,2);
  ink('#917056',cx-2,feet-22,1,19);
  for(const [bi,[dx,dy,rx,ry]] of boughs.entries()){
    const bx=cx+dx*mirror,by=feet+dy;
    for(let k=-ry;k<=ry;k+=2){
      const wave=Math.sqrt(Math.max(0,1-(k/ry)**2));
      const w=Math.max(2,Math.floor(rx*wave)+Math.floor(4*hash2(bi+variant,k,136)));
      ink(k<0?'#5d6844':'#444f36',bx-w,by+k,2*w,2);
    }
    for(let n=0;n<19;n++){
      const dx=hash2(n,bi+variant,562),dy=hash2(n,bi+variant,48);
      const lx=bx+Math.round((dx-.5)*rx*1.65),ly=by+Math.round((dy-.5)*ry*1.5);
      ink(n%4?'#778058':'#92916a',lx,ly,2+n%5,1+n%2);
      if(n%6===0){
        ink('#af6739',lx+1,ly+2,3,3);
        ink(ORCHARD_FRUIT,lx+1,ly+2,2,1);
      }
    }
  }
}

function dryingTray(ink:Ink,r:RoomDef,x:number,f:number):void{
  if(!canRoot(r,x,f)||!canRoot(r,x+1,f))return;
  const left=q(x)+3,y=q(f);
  for(const [dx,h] of [[4,12],[24,10]] as const){
    ink('#563d30',left+dx,y-h,3,h);
    ink('#78573e',left+dx,y-h+1,1,h-1);
  }
  ink('#624536',left,y-14,29,3);
  ink(ORCHARD_TRAY,left+2,y-14,25,1);
  for(let i=0;i<9;i++){
    const px=left+4+i*2+(i%3===0?1:0);
    ink(i%3===0?'#bd733d':ORCHARD_FRUIT,px,y-16-i%2,2,2);
  }
}

export function expeditionAshtOrchardArchitecture(room:RoomDef):Paint|undefined{
  if(!isAuthoredAshtOrchard(room))return;
  return render((c,ink)=>{
    drawOrchardKnees(c,room,ORCHARD_KNEES);
    for(const [x,v] of [[30,1],[39,6],[45,2]] as const)tree(c,ink,room,x,43,v);
    dryingTray(ink,room,49,43);
    // Fake tiles already occlude the whole cavity until the body enters.
    // Tint only their actual footprint, never the exterior wall or approach.
    for(const [y,row] of room.rows.entries())for(let x=0;x<row.length;x++){
      if(row[x]!=='?')continue;
      const a=q(x),b=q(y);
      ink(ORCHARD_MATTE,a,b,TILE,TILE);
      for(let i=0;i<3;i++){
        ink(i%2?'#392b21':'#3c3025',a+2+Math.floor(8*hash2(x+i,y,136)),b+2+Math.floor(12*hash2(y+i,x,137)),3+i%2,1);
      }
    }
  });
}

function linked(pasture:RoomDef,orchard:RoomDef):boolean{
  if(!isAuthoredAshtPasture(pasture)||!isAuthoredAshtOrchard(orchard)||
    !pasture.secret||!orchard.secret||pasture.x+1!==orchard.x||pasture.y!==orchard.y+orchard.h)return false;
  return [13,14,15,16].every(x=>at(orchard,x,orchard.h*CELL_H-1)==='.'&&at(pasture,x+CELL_W,0)==='.');
}

export function isAshtOrchardPreviewPair(from:RoomDef,to:RoomDef,i:number,j:number):boolean{
  return (i===1&&j===-1&&linked(from,to))||(i===0&&j===3&&linked(to,from));
}

/** Snapshot art is limited to approach carpentry, never the orchard interior. */
export function expeditionAshtOrchardApron(room:RoomDef,from:RoomDef|undefined,dy:number):Paint|undefined{
  if(!from)return;
  if(dy===-1&&linked(from,room))return render(c=>drawOrchardKnees(c,room,ORCHARD_KNEES.slice(0,2)));
  if(dy===1&&linked(room,from))return render(c=>drawOrchardKnees(c,room,ORCHARD_SPUR_KNEES.slice(0,2)));
}
