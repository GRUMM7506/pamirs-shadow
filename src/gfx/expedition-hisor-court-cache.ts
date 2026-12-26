import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimCourtCache,RIM_COURT_CACHE_LAYOUT as L} from '../world/court-rim-cache-route';
import {isAuthoredRimCourtRoad} from '../world/court-rim-road-route';
import {courtCacheLinked} from '../story/expedition-court-cache-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#402931',WOOD='#694741',IRON='#75656a',COPPER='#aa815e',CLAY='#915d50',SILT='#987161',LIME='#b1a08d',CLOTH='#526c66';
const MASONRY=['#64433f','#735048','#855c50','#9a6f5c'] as const;
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
 for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;
}
function rivet(c:C,x:number,y:number):void{ink(c,DARK,x-3,y-2,7,5);ink(c,IRON,x-2,y-1,5,3);ink(c,COPPER,x-1,y-1,2);}
function post(c:C,x:number,y:number,v:number):void{
 if(v-y<5)return;ink(c,DARK,x-5,y,11,v-y);ink(c,WOOD,x-4,y+1,9,v-y-2);ink(c,SILT,x-3,y+2,1,v-y-4);
 ink(c,DARK,x-7,v-5,15,5);ink(c,MASONRY[1],x-6,v-4,13,3);ink(c,LIME,x-5,v-4,11);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 const v=p(f);
 for(const [tx,d] of [[a,-1],[b,1]] as const){
  const x=p(tx+.5);
  if(at(r,tx+d,f)==='#'){const u=p(tx+(d===1?1:0));stroke(c,DARK,u,v+13,x,v+3,4);stroke(c,WOOD,u,v+13,x,v+3,2);rivet(c,x,v+3);}
  else{
   let y=f-1;while(y>=f-4&&at(r,tx,y)==='.')y--;
   if(y>=f-4&&['#','='].includes(at(r,tx,y)??'')){stroke(c,DARK,x,p(y)+4,x,v+4,3);stroke(c,COPPER,x,p(y)+4,x,v+4);rivet(c,x,v+4);}
  }
 }
}
/** Native third ring is attached to the real west cove roof, not a
 * fake second target. The actual local rivet's small bracket is fixed
 * to existing brick and only the actor paints its optical response. */
function roadMount(c:C,r:RoomDef):void{
 const [tx,ty]=L.ring,[rx,ry]=L.ringRoof;
 if(tx===rx&&at(r,tx,ry)==='#'&&r.rows.slice(ry+1,ty+1).every(s=>s[tx]==='.')&&r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length===1){
  const x=p(tx+.5),top=p(ry+1),end=p(ty+.5)-4;
  ink(c,DARK,x-9,top-2,19,7);ink(c,MASONRY[1],x-8,top-1,17,5);ink(c,CLAY,x-7,top-1,15);ink(c,IRON,x-5,top+2,11,3);rivet(c,x-6,top+3);rivet(c,x+6,top+3);
  stroke(c,DARK,x,top+5,x,end,4);
  for(let y=top+6;y<end-3;y+=6){ink(c,IRON,x-1,y,3,4);ink(c,COPPER,x-2,y+1,1,3);}
  ink(c,DARK,x-5,end-10,11,6);ink(c,MASONRY[2],x-4,end-9,9,4);
  ink(c,COPPER,x-3,end-9,7,1);ink(c,DARK,x-3,end-4,7,4);ink(c,IRON,x-2,end-3,5,3);
 }
 const [a,b,f]=L.shelf;
 // Real narrow slab is a cantilever from actual adjacent hard masonry
 // ABOVE the future concealed gate. Its side stays don't outline gate.
 if(r.rows[f]?.slice(a,b+1)==='='.repeat(b-a+1)&&at(r,a-1,L.rivetBack[1])==='#'){
  const x=p(a),y=p(f),backY=p(L.rivetBack[1]+.5);
  stroke(c,DARK,x-2,backY,x+8,y+3,3);stroke(c,WOOD,x-2,backY,x+8,y+3);
  rivet(c,x+8,y+3);
 }
 const [sx,sy]=L.rivet,[bx,by]=L.rivetBack;
 if(bx===sx-1&&by===sy&&at(r,bx,by)==='#'&&at(r,sx,sy)==='.'){
  const x=p(bx+1),y=p(sy+.5);
  ink(c,DARK,x-1,y-3,10,7);ink(c,CLAY,x,y-2,8,5);ink(c,COPPER,x+2,y-1,6,2);
 }
}
function bank(c:C,r:RoomDef,a:number,b:number,f:number):void{
 // A worn footing and scattered repaired bricks on the actual stone
 // edge, not new treads in air.
 for(let tx=a;tx<=b;tx++)if(dry(r,tx,tx,f)&&hash2(tx,f,230)>.54){
  const x=p(tx)+2,v=p(f);ink(c,DARK,x,v-2,12,2);ink(c,SILT,x+1,v-2,10);
  if(hash2(tx,f,231)>.6)ink(c,LIME,x+3,v-2,4);
 }
}
function worktable(c:C,r:RoomDef):void{
 const [tx,ty]=L.claim,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;
 const x=p(tx+.5),v=p(f);for(const d of [-1,1])post(c,x+d*17,v-17,v);
 ink(c,DARK,x-23,v-18,47,6);ink(c,WOOD,x-22,v-17,45,4);ink(c,LIME,x-21,v-18,43);
 // Two actual small copper fasteners and a short mallet remain in
 // the quiet repairer workspace, not additional collectible objects.
 for(const d of [-1,1]){ink(c,DARK,x+d*17-3,v-23,7,5);ink(c,COPPER,x+d*17-2,v-22,5,3);}
 ink(c,DARK,x-17,v-12,35,3);ink(c,CLAY,x-16,v-11,33,1);
}
function repairRack(c:C,r:RoomDef):void{
 const tx=L.note[0],f=L.note[1]+1;if(!dry(r,tx-2,tx+2,f,3))return;
 const x=p(tx+.5),v=p(f),top=v-40;for(const d of [-1,1])post(c,x+d*23,top,v);
 ink(c,DARK,x-28,top,57,6);ink(c,WOOD,x-27,top+1,55,4);ink(c,LIME,x-26,top+1,53);
 // Spare iron tongs and laid copper plate have physical holders.
 for(const d of [-1,1]){
  const u=x+d*13;stroke(c,DARK,u,top+6,u+d*5,v-5,3);stroke(c,IRON,u,top+6,u+d*5,v-5);
  ink(c,COPPER,u+d*4-2,v-9,5,4);
 }
 ink(c,DARK,x-10,top+8,21,27);ink(c,CLOTH,x-9,top+9,19,25);
 for(let j=0;j<4;j++)ink(c,LIME,x-7,top+11+j*6,15);
}
function masonryStack(c:C,r:RoomDef):void{
 const [,b,f]=L.westBank,tx=b-4;if(!dry(r,tx-2,tx+2,f,3))return;
 const x=p(tx+.5),v=p(f);
 // A handful of stacked fired bricks on dry floor below; broken
 // edges and varied courses tie the cache to the real wall repair.
 ink(c,DARK,x-25,v-3,51,3);ink(c,WOOD,x-24,v-3,49,2);
 for(let row=0;row<3;row++){
  const n=4-row,y=v-3-(row+1)*6,start=x-n*6;
  for(let i=0;i<n;i++){
   const u=start+i*12+(row%2?1:0);ink(c,DARK,u,y,12,6);ink(c,MASONRY[(row+i)%4]!,u+1,y+1,10,4);ink(c,SILT,u+1,y+1,9);
  }
 }
}
function local(c:C,r:RoomDef):void{
 for(const f of L.shaftTreads)tread(c,r,L.shaft[0],L.shaft[1],f);
 for(const s of [L.eastBank,L.middleBank,L.westBank,L.upper])bank(c,r,s[0],s[1],s[2]);
 masonryStack(c,r);worktable(c,r);repairRack(c,r);
}
/** Only exact authored reciprocal secret pair gets new scenery; old
 * castle court and earlier garden mirror remain the original base. */
export function rimCourtCacheArchitecture(room:RoomDef,cache:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimCourtCache(room),old=isAuthoredRimCourtRoad(room);
 if((!here&&!old)||!courtCacheLinked(here?room:cache,old?room:road))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else roadMount(c,room);c.restore();};
}
