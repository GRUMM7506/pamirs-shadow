import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {FANN_GLASS_LAYOUT as L,isAuthoredFannGlass} from '../world/glass-route';
import {glassLinked} from '../story/expedition-glass-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type Painter=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
type C=CanvasRenderingContext2D;
const DARK='#302b40', ROCK='#514659', WORN='#8e7f90', METAL='#6b7883', EDGE='#adada7', TEAL='#659699', OCHRE='#a88b70';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function rivet(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,METAL,x-1,y-1,3,2);ink(c,EDGE,x,y-1,1);
}
function ground(r:RoomDef,l:number,b:number,f:number,head=1):boolean{
  for(let x=l;x<=b;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function tread(c:C,r:RoomDef,l:number,b:number,f:number):void{
  if(r.rows[f]?.slice(l,b+1)!=='='.repeat(b-l+1))return;
  for(const [x,d] of [[l,-1],[b,1]] as const){
    const u=px(x+(d===1?1:0)),v=px(f);
    if(at(r,x+d,f)==='#'&&at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.'){
      stroke(c,DARK,u,v+24,u-d*15,v+6,4);stroke(c,METAL,u,v+23,u-d*15,v+6,2);
      rivet(c,u-d*3,v+7);
    }else{
      const center=px(x+.5);let stop=f+1;
      while(stop<=f+4&&at(r,x,stop)==='.')stop++;
      if(stop<=f+4&&at(r,x,stop)==='#'){
        ink(c,DARK,center-3,v+5,7,px(stop)-v-5);ink(c,METAL,center-1,v+6,3,px(stop)-v-9);rivet(c,center,v+7);
      }
    }
  }
}
function runs(c:C,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
  for(const f of fs)for(let x=a;x<=b;){
    if(at(r,x,f)!=='='){x++;continue;}const l=x;
    while(x<=b&&at(r,x,f)==='=')x++;
    tread(c,r,l,x-1,f);
  }
}
function wear(c:C,r:RoomDef,l:number,b:number,f:number):void{
  for(let x=l;x<=b;x++)if(ground(r,x,x,f)&&hash2(x,f,207)>.45){
    const u=px(x),v=px(f);ink(c,DARK,u+2,v-2,12,2);ink(c,WORN,u+4,v-2,8);
  }
}
/** Subtle crystals grow downward FROM the actual stone lip, not from
 * the water or a traversable false ceiling. Short contour follows
 * contact at the real roof edge; head clearance never changes. */
function limestoneLip(c:C,r:RoomDef,l:number,b:number,underside:number):void{
  for(let x=l;x<=b;x++){
    if(at(r,x,underside-1)!=='#'||at(r,x,underside)!=='.')continue;
    const u=px(x),v=px(underside);
    ink(c,DARK,u,v,16,4);ink(c,ROCK,u,v,16,2);
    if(hash2(x,underside,207)>.38){
      const k=u+3+Math.floor(hash2(x,1,207)*5),h=3+Math.floor(hash2(x,2,207)*5);
      ink(c,DARK,k-2,v,5,h);ink(c,METAL,k-1,v,3,h-1);
      ink(c,TEAL,k-1,v+1,1,Math.max(1,h-2));ink(c,EDGE,k,v,1,2);
    }
    if(x===b){ink(c,WORN,u+13,v,3,3);ink(c,EDGE,u+14,v,2,1);}
  }
}
/** Water contact marks only on genuine rock bed, and only under
 * native wet tiles. No local fill/air bubbles or fake waterline. */
function wetBed(c:C,r:RoomDef,l:number,b:number,bed:number):void{
  for(let x=l;x<=b;x++)if(at(r,x,bed)==='#'&&at(r,x,bed-1)==='~'){
    const u=px(x),v=px(bed);
    ink(c,DARK,u+1,v-3,14,3);ink(c,TEAL,u+3,v-2,10,1);
    if(hash2(x,bed,207)>.65)ink(c,METAL,u+7,v-4,2,2);
  }
}
function niche(c:C,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  // Grounded sample tray and two limestone fragments, no collectible.
  for(const d of [-1,1]){
    ink(c,DARK,u+d*12-2,v-18,5,18);ink(c,OCHRE,u+d*12-1,v-17,2,15);
  }
  ink(c,DARK,u-17,v-20,35,4);ink(c,ROCK,u-16,v-19,33,2);
  for(const [dx,h] of [[-9,5],[3,7]] as const){
    ink(c,DARK,u+dx-4,v-20-h,9,h);
    ink(c,METAL,u+dx-3,v-20-h+1,7,h-1);ink(c,EDGE,u+dx-2,v-20-h+1,3,2);
  }
}
function collar(c:C,r:RoomDef,l:number,b:number,y:number,d:1|-1):void{
  if(r.rows[y]?.slice(l,b+1)!=='.'.repeat(b-l+1))return;
  const v=px(y+(d<0?1:0));
  for(const [x,k] of [[l,-1],[b,1]] as const){
    if(at(r,x+k,y)!=='#')continue;
    const u=px(x+(k===1?1:0));
    ink(c,DARK,u+(k===1?-5:0),v+(d<0?-7:0),5,7);
    ink(c,METAL,u+(k===1?-4:1),v+(d<0?-6:1),3,4);
    rivet(c,u-k*2,v+d*3);
  }
}
function native(c:C,r:RoomDef):void{
  runs(c,r,L.roof[0],L.roof[1],L.roofTreads);
  runs(c,r,L.rightShaft[0],L.rightShaft[1],L.rightTreads);
  runs(c,r,L.leftShaft[0],L.leftShaft[1],L.leftTreads);
  const [l,b,t]=L.lip; limestoneLip(c,r,l,b,L.lip[3]+1);
  // Visible short strata immediately below the actual lip, clear
  // of exposed water line and the legal jump opening.
  for(let x=l;x<=b;x++)if(at(r,x,t-1)==='.'&&at(r,x,t)==='#'){
    const u=px(x),v=px(t);ink(c,ROCK,u+1,v-2,14,2);
  }
  wetBed(c,r,L.poolWater[0],L.poolWater[2],L.poolWater[3]+1);
  wear(c,r,L.leftBank[0],L.leftBank[1],L.leftBank[2]);
  wear(c,r,L.rightBank[0],L.rightBank[1],L.rightBank[2]);
  wear(c,r,L.ledge[0],L.ledge[1],L.ledge[2]);
  niche(c,r,36,11);
  // Actual stair structure only; no floating ornamental frame
  // across the surface opening or the receiving shelf.
  runs(c,r,26,32,[22,25,27]);runs(c,r,42,53,[22]);
  collar(c,r,L.roof[0],L.roof[1],L.roof[2],1);
  collar(c,r,L.bottom[0],L.bottom[1],L.bottom[2],-1);
}
function oldPool(c:C,r:RoomDef):void{
  collar(c,r,L.pool[0],L.pool[1],L.pool[2],-1);
  runs(c,r,L.pool[0],L.pool[1],L.poolTreads);
}
function oldGlow(c:C,r:RoomDef):void{
  collar(c,r,L.glow[0],L.glow[1],L.glow[2],1);
  runs(c,r,L.glow[0],L.glow[1],L.glowTreads);
}
/** Exact authored pair only. Existing Pool/Glow architecture is the
 * identical prefix; the new dry collars cannot leak the secret.
 * Actual wet surface and earned paper stay in the live actor. */
export function fannGlassArchitecture(room:RoomDef,glass:RoomDef|undefined,pool:RoomDef|undefined,glow:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredFannGlass(room),fromPool=room.id==='k_pool',fromGlow=room.id==='k_glow';
  const p=glassLinked(local?room:glass,fromPool?room:pool,'pool'),g=glassLinked(local?room:glass,fromGlow?room:glow,'glow');
  if(local?!p&&!g:fromPool?!p:fromGlow?!g:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(fromPool)oldPool(c,room);else oldGlow(c,room);c.restore();
  };
}
