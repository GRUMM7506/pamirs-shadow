import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {ASHT_FOLD_LAYOUT,isAuthoredAshtFold} from '../world/asht-fold-route';
import {isAuthoredAshtOrchard} from '../world/asht-orchard-route';
import {CELL_W,type RoomDef} from '../world/room';
import {line} from './bossfx';

type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;
type Paint=(c:CanvasRenderingContext2D)=>void;
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const grounded=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='#'&&at(r,x,y-1)==='.';
const q=(t:number)=>Math.round(t*TILE);
function layer(draw:(c:CanvasRenderingContext2D,ink:Ink)=>void):Paint{
  return c=>{
    c.save();
    draw(c,(ink,x,y,w,h)=>{c.fillStyle=ink;c.fillRect(x,y,w,h);});
    c.restore();
  };
}

export const FOLD_HINGE='#9d825d';
export const FOLD_TEA_COPPER='#b47e51';
export const FOLD_POCKET_BACK='#30251d';
export const FOLD_SHELF_FOOT='#8f7452';

function stoneLanding(ink:Ink,r:RoomDef,x:number,f:number):void{
  if(!grounded(r,x,f))return;
  for(let i=0;i<3;i++){
    const noise=hash2(x,i,137);
    ink(i===1?'#9e885e':'#786344',q(x)+2+Math.floor(noise*6),q(f)-2-i%2,3+Math.floor(noise*4),1);
  }
}

function brace(ink:Ink,r:RoomDef,x:number,roof:number,f:number):void{
  if(!grounded(r,x,f)||at(r,x,roof)!=='#'||at(r,x,roof+1)!=='.')return;
  const l=q(x+.5)-5,t=q(roof+1),y=q(f);
  // Backing timbers seat against the roof and rest on the same stone deck as the flock.
  ink('#503a2e',l,t,11,y-t);
  ink('#73543d',l+2,t,5,y-t-4);
  ink('#85694d',l+2,t+4,1,y-t-12);
  for(const py of [t+8,y-17]){
    ink('#65513f',l-2,py,15,4);
    ink(FOLD_HINGE,l,py,2,3);
    ink(FOLD_HINGE,l+9,py,2,3);
  }
}
function lambLoft(c:CanvasRenderingContext2D,ink:Ink,r:RoomDef):void{
  const f=ASHT_FOLD_LAYOUT.lane[2],top=ASHT_FOLD_LAYOUT.lamb[1]+1;
  for(const [x,knee] of [[22,24],[27,25]] as const){
    if(at(r,x,top)!=='='||!grounded(r,x,f)||at(r,knee,top)!=='=')continue;
    const px=q(x+.5),y=q(top)+5,bottom=q(f);
    ink('#514034',px-3,y,7,bottom-y);
    ink('#775c45',px-1,y,2,bottom-y);
    c.fillStyle='#614a37';line(c,px,bottom-9,q(knee+.5),y,3);
    ink(FOLD_SHELF_FOOT,px-5,bottom-4,11,4);
  }
}
function rail(c:CanvasRenderingContext2D,ink:Ink,r:RoomDef,l:number,h:number,f:number):void{
  if(!grounded(r,l,f)||!grounded(r,h,f))return;
  const y=q(f),left=q(l+.5),right=q(h+.5);
  for(const x of [left,right]){
    ink('#4f422e',x-2,y-17,5,17);
    ink('#85715a',x-1,y-15,1,13);
  }
  c.fillStyle='#66513e';line(c,left,y-11,right,y-10,3);
  for(let x=left+4;x<right-4;x+=7)ink('#8f7658',x,y-11,2,1);
}
function tea(ink:Ink,r:RoomDef,x:number,f:number):void{
  if(!grounded(r,x,f)||!grounded(r,x+1,f))return;
  const l=q(x)+2,y=q(f);
  ink('#483830',l+3,y-8,4,8);ink('#483830',l+22,y-8,4,8);
  ink('#846346',l,y-10,30,3);
  ink('#523e2d',l+10,y-20,11,10);
  ink(FOLD_TEA_COPPER,l+11,y-19,8,8);
  ink('#cf9c65',l+13,y-18,2,5);
  ink('#70513f',l+12,y-22,7,3);
  ink(FOLD_TEA_COPPER,l+18,y-17,5,2);
  ink('#ab9981',l+25,y-13,4,3);
}

export function expeditionAshtFoldArchitecture(room:RoomDef):Paint|undefined{
  if(!isAuthoredAshtFold(room))return;
  return layer((c,ink)=>{
    for(const x of [34,54,73,91])brace(ink,room,x,3,15);
    for(const [l,r] of [[35,41],[67,72]] as const)rail(c,ink,room,l,r,15);
    lambLoft(c,ink,room);
    for(const x of [102,106,110,114,118])stoneLanding(ink,room,x,11);
    tea(ink,room,81,15);
    for(const [y,row] of room.rows.entries())for(let x=0;x<row.length;x++)if(row[x]==='?'){
      ink(FOLD_POCKET_BACK,q(x),q(y),TILE,TILE);
      const noise=hash2(x,y,137);
      ink('#3a2d23',q(x)+3+Math.floor(noise*6),q(y)+5+Math.floor(noise*7),3,1);
    }
  });
}

function opened(orchard:RoomDef,fold:RoomDef):boolean{
  if(!isAuthoredAshtOrchard(orchard)||!isAuthoredAshtFold(fold)||!orchard.secret||!fold.secret||
    fold.x+fold.w!==orchard.x||fold.y!==orchard.y)return false;
  const [x,t,b]=ASHT_FOLD_LAYOUT.orchard;
  for(let y=t;y<=b;y++)if(at(orchard,0,y)!=='.'||at(fold,x,y)!=='.')return false;
  return x===fold.w*CELL_W-1;
}
export function isAshtFoldPreviewPair(from:RoomDef,to:RoomDef,i:number,j:number):boolean{
  return j===0&&((i===-1&&opened(from,to))||(i===from.w&&opened(to,from)));
}
export function expeditionAshtFoldApron(room:RoomDef,from:RoomDef|undefined,dx:number):Paint|undefined{
  if(!from)return;
  if(dx===-1&&opened(from,room))return layer((_,ink)=>{
    for(const x of [115,117,118])stoneLanding(ink,room,x,11);
  });
  if(dx===1&&opened(room,from))return layer((_,ink)=>{
    for(const x of [1,2,4])stoneLanding(ink,room,x,11);
  });
}
