import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { isAuthoredClay } from '../world/clay-route';
import { DYE_GATE,DYE_LAYOUT as D,isAuthoredDye } from '../world/dye-route';
import type { RoomDef } from '../world/room';
import { isAuthoredGateInside } from '../world/sogd-evacuation';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Face=readonly [number,number,number];
const EDGE='#443832', WOOD='#73594f', GRAIN='#9d7c64', PIN='#baa086';
const MORTAR='#58424a', CLAY='#805b56', SALT='#ad8d7b';
const p=(a:number)=>Math.round(a*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const dryFloor=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='#'&&at(r,x,y-1)==='.';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),h);
}
function grain(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

function verticalOpen(r:RoomDef,[a,b,y]:Face):boolean{
  return r.rows[y]?.slice(a,b+1)==='.'.repeat(b-a+1)&&
    !!r.ents?.some(e=>e.type==='gate'&&e.flag===DYE_GATE&&e.x===a&&e.y===y&&e.w===b-a+1&&e.h===1);
}
function horizontalOpen(r:RoomDef,[x,a,b]:Face):boolean{
  return Array.from({length:b-a+1},(_,i)=>at(r,x,a+i)).every(v=>v==='.')&&
    !!r.ents?.some(e=>e.type==='gate'&&e.flag===DYE_GATE&&e.x===x&&e.y===a&&e.w===1&&e.h===b-a+1);
}

function vat(c:CanvasRenderingContext2D,r:RoomDef,[tx,ty]:readonly [number,number]):void{
  const f=ty+1,x=p(tx+.5),y=p(f);
  if(![tx-1,tx,tx+1].every(a=>dryFloor(r,a,f)))return;
  // Kiln-fired oval, discoloration on the sides, and a low waterline in the vessel.
  // The support stays dry. These are pixels on a basin, not swimming water or an extra tile.
  ink(c,EDGE,x-16,y-3,32,3);
  for(let j=0;j<9;j++){
    const inset=Math.floor(j/3)*2;
    ink(c,j%3===0?'#68474b':CLAY,x-20+inset,y-12+j,40-inset*2);
    if(j>1)ink(c,'#945e5f',x-15+inset,y-12+j,8);
    if(j===5||j===7)ink(c,MORTAR,x+3,y-12+j,10-inset);
  }
  ink(c,EDGE,x-20,y-13,40,3);
  ink(c,'#414251',x-16,y-12,33,2);
  ink(c,'#66717b',x-12,y-12,18);
  ink(c,'#944f61',x+3,y-11,10);
  ink(c,SALT,x-18,y-13,10);
  ink(c,CLAY,x+10,y-13,8);
}

function woodPost(c:CanvasRenderingContext2D,x:number,top:number,floor:number):void{
  ink(c,EDGE,x-3,top,7,floor-top);
  ink(c,WOOD,x-2,top+2,5,floor-top-3);
  ink(c,GRAIN,x-1,top+3,1,floor-top-8);
  for(let y=top+7;y<floor-6;y+=11)ink(c,EDGE,x-2,y,5,2);
  ink(c,EDGE,x-5,floor-3,11,3);
  ink(c,GRAIN,x-4,floor-3,7);
}

function workingFrame(c:CanvasRenderingContext2D,r:RoomDef,[tx,ty]:readonly [number,number]):void{
  const f=ty+1,x=p(tx+.5),y=p(f),l=x-32,rr=x+32,top=y-48;
  if(![tx-2,tx,tx+2].every(a=>dryFloor(r,a,f)))return;
  // Bare rear stand. The interactive wood pegs, damp swatch and durable copy
  // occupy the open centre; none of those states exists in this scenery.
  for(const a of [l,rr]){
    woodPost(c,a,top,y);
    grain(c,EDGE,a,y-42,a+(a<x?-6:6),y-3,3);
    ink(c,PIN,a-1,top+6,3,2);
  }
  ink(c,EDGE,l-4,top,rr-l+9,7);
  ink(c,WOOD,l-3,top+1,rr-l+7,4);
  ink(c,GRAIN,l+1,top+1,rr-l-2);
  // Plain straps suspend the original actor draw. The side arm stays empty
  // until the actor really hangs its local copy; the scene draws no seam.
  for(const offset of [-6,4]){
    ink(c,WOOD,x+offset,top+6,2,14);
    ink(c,GRAIN,x+offset,top+6,1,10);
  }
  grain(c,EDGE,rr-1,y-36,rr+23,y-28,3);
  ink(c,EDGE,rr-1,y-28,26,4);
  ink(c,WOOD,rr+2,y-28,22,2);
  ink(c,PIN,rr+17,y-27,2,1);
  for(const dx of [-32,-20,21,33]){
    ink(c,MORTAR,x+dx,top+3,3,2);
    ink(c,PIN,x+dx+1,top+2,1,1);
  }
}

function stains(c:CanvasRenderingContext2D,r:RoomDef,l:number,rr:number,f:number):void{
  for(let x=l;x<=rr;x++)if(dryFloor(r,x,f)){
    const y=p(f),u=p(x),h=hash2(x,f,161),col=h<.35?'#745562':h<.65?'#655b65':'#756260';
    ink(c,MORTAR,u+2,y-2,13,2);
    ink(c,col,u+2+Math.floor(h*5),y-2,8);
    if(h>.6)ink(c,SALT,u+4+Math.floor(h*7),y-4,1);
  }
}

function restCloth(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(![tx-1,tx,tx+1].every(a=>dryFloor(r,a,f)))return;
  const x=p(tx+.5),y=p(f);
  // Dried stock away from the sampler: no spots, matching marks, or copy-shaped silhouette.
  woodPost(c,x-14,y-30,y);woodPost(c,x+13,y-30,y);
  ink(c,EDGE,x-18,y-31,36,4);
  ink(c,GRAIN,x-17,y-30,34);
  for(let k=0;k<24;k++){
    const w=25-Math.floor(k/8);
    ink(c,k%5===0?'#8a6e80':'#6e526a',x-13,y-27+k,w);
    ink(c,'#9e7e89',x-12+(k%2),y-27+k,2);
    ink(c,'#554459',x+2,y-27+k,2+(k%2));
    if(k>=21)ink(c,'#a2828d',x-11+(k-21)*4,y-26+k,1);
  }
}

function seat(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,sx:number,sy:number):void{
  if(at(r,x,f)!=='='||at(r,sx,sy)!=='#')return;
  const a=p(x+.5),b=p(f)+4,u=p(sx+(sx<x?.9:.1)),v=p(sy)+5;
  grain(c,EDGE,a,b,u,v,5);grain(c,GRAIN,a,b-1,u,v-1,2);
  ink(c,WOOD,a-3,b-3,7,4);ink(c,PIN,a-1,b-2,2,1);
}

function treads(c:CanvasRenderingContext2D,r:RoomDef,[l,rr]:readonly [number,number],rows:readonly number[]):void{
  for(const f of rows)for(const [x,d] of [[l,-1],[rr,1]] as const){
    for(const offset of [0,1,-1,2,-2])if(at(r,x+d,f+offset)==='#'){
      seat(c,r,x,f,x+d,f+offset);
      break;
    }
  }
}

function shaftFoot(c:CanvasRenderingContext2D,r:RoomDef,x:number,rows:readonly number[],f:number):void{
  const [top]=rows;
  if(top===undefined||at(r,x,top)!=='='||!dryFloor(r,x,f))return;
  const u=p(x+.55),y=p(top)+4,bottom=p(f);
  woodPost(c,u,y,bottom);
  for(const row of rows)if(at(r,x,row)==='='){
    ink(c,EDGE,u-5,p(row)+2,11,4);
    ink(c,GRAIN,u-4,p(row)+2,9);
    ink(c,PIN,u-1,p(row)+3,3);
  }
}

function jamb(c:CanvasRenderingContext2D,r:RoomDef,[x,first,last]:Face):void{
  // Leave the entire physical shutter plane to its actor. Build a narrow
  // pelmet against supporting masonry and a post on the real near-side ledge.
  const d=x===0?1:-1,f=last+1;
  if(!dryFloor(r,x+d,f)||at(r,x,first-1)!=='#')return;
  const u=p(x+d+.5),y=p(f),top=p(first)-4;
  woodPost(c,u,top,y);
  const face=p(d>0?x+1:x),l=Math.min(u,face),w=Math.abs(u-face);
  ink(c,EDGE,l,top,w+1,6);
  ink(c,WOOD,l+1,top+1,w-1,3);
  ink(c,PIN,u-1,top+2,2,2);
}

export function dyeArchitecture(room:RoomDef,dyeRoom?:RoomDef,clayRoom?:RoomDef,
  insideRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredDye(room),dye=native?room:dyeRoom;
  if(!dye||!isAuthoredDye(dye))return base;
  const clay=isAuthoredClay(room)?room:clayRoom;
  const inside=isAuthoredGateInside(room)?room:insideRoom;
  const linkedClay=!!clay&&isAuthoredClay(clay)&&verticalOpen(clay,D.clay.clay)&&verticalOpen(dye,D.clay.dye);
  const linkedInside=!!inside&&isAuthoredGateInside(inside)&&horizontalOpen(inside,D.inside.inside)&&horizontalOpen(dye,D.inside.dye);
  const claySide=linkedClay&&room===clay,insideSide=linkedInside&&room===inside;
  if(!native&&!claySide&&!insideSide)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(native){
      vat(c,room,D.basin);
      stains(c,room,23,47,D.basin[1]+1);
      workingFrame(c,room,D.frame);
      restCloth(c,room,51,D.floor);
      if(linkedClay){
        const [left,right]=D.clay.dye;
        const [roof,...lower]=D.roofTreads;
        treads(c,room,[left,right],[roof]);
        shaftFoot(c,room,right,lower,D.floor);
      }
      if(linkedInside)jamb(c,room,D.inside.dye);
    }
    if(claySide){
      treads(c,room,D.clayShaft.span,D.clayShaft.treads);
      const [l,r,f]=D.clayShaft.lip;
      treads(c,room,[l,r],[f]);
    }
    if(insideSide)jamb(c,room,D.inside.inside);
    c.restore();
  };
}
