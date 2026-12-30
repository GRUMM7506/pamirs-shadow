import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {RUINS_COIN_LAYOUT as L,isAuthoredRuinsCoin} from '../world/coin-route';
import {coinLinked} from '../story/expedition-coin-route';
import {coinMeasureFrame} from './panjakent-coin';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#392d2c', WOOD='#68473d', WARM='#a57a52',
  PALE='#d2b185', METAL='#695c53', EDGE='#a18a72', ALGAE='#8b6d55';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=2):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function rivet(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,WARM,x-1,y-1,3,2);ink(c,PALE,x,y-1,1);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,METAL,u-6,v-3,13,3);ink(c,EDGE,u-5,v-3,11);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)&&(all||hash2(x,f,186)>.61)){
    const a=px(x),v=px(f);ink(c,DARK,a+2,v-2,12,2);ink(c,ALGAE,a+3,v-2,10);
  }
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+1,7,v-y-4);
  ink(c,WARM,u-2,y+3,1,v-y-6);
  foot(c,u,v);
}
/** Native Rock treads sit against true stone, their brackets remain
 * within the new vertical collar. No old waterline details change. */
function anchoredTread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=px(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x+d,f)!=='#')continue;
    const u=px(x+(d===1?1:0)),b=v+(at(r,x+d,f+1)==='#'?24:13);
    ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);
    stroke(c,DARK,u+d,b,u-d*18,v+5,4);stroke(c,METAL,u+d,b,u-d*18,v+5,2);
    stroke(c,EDGE,u,b-1,u-d*18,v+5);rivet(c,u-d*4,v+7);
  }
}
/** True measure station: grounded rear carpentry and actual
 * suspended beam. Dynamic cup/measure only actor draws. */
function measureStand(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!ground(r,tx-1,tx+1,f,3))return;
  const x=px(tx+.5),v=px(f),y=v-40;
  for(const d of [-1,1])post(c,x+d*19,y,v);
  ink(c,DARK,x-24,y-3,49,7);ink(c,WOOD,x-23,y-2,47,5);ink(c,WARM,x-22,y-2,45);
  for(const d of [-1,1]){
    rivet(c,x+d*18,y);stroke(c,DARK,x+d*19,v-7,x+d*10,v-18,3);stroke(c,WARM,x+d*19,v-7,x+d*10,v-18);
  }
  ink(c,DARK,x-13,y+4,27,3);ink(c,METAL,x-12,y+5,25,2);
  for(const d of [-1,1])rivet(c,x+d*9,y+5);
}
/** Actual weight rests in a little grounded wood cradle. No
 * duplicate artifact baked in; carrier moves real local body. */
function weightRack(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!ground(r,tx-1,tx+1,f,2))return;
  const x=px(tx+.5),v=px(f);
  for(const d of [-1,1]){
    ink(c,DARK,x+d*13-4,v-8,9,8);ink(c,WOOD,x+d*13-3,v-7,7,7);ink(c,WARM,x+d*13-2,v-7,5);
  }
  ink(c,DARK,x-18,v-5,37,5);ink(c,WOOD,x-17,v-4,35,4);ink(c,WARM,x-16,v-4,33);
}
/** A physically mounted overhead chain rail follows only the
 * true native carriage lane. No broad fake platform/collider. */
function cageRail(c:CanvasRenderingContext2D,r:RoomDef):void{
  const a=L.crest[0],b=L.cage[1],roof=11,f=14;
  for(let x=a;x<=b;x++){
    if(at(r,x,roof)!=='#')return;
    for(let y=roof+1;y<=f;y++)if(at(r,x,y)!=='.')return;
  }
  const x=px(a),z=px(b+1),top=px(roof+1),v=px(f);
  stroke(c,DARK,x,v,z-2,v,2);stroke(c,METAL,x,v,z-1,v);
  for(const tx of [a,b]){
    const u=px(tx+.5);ink(c,DARK,u-8,top,17,6);ink(c,METAL,u-7,top+1,15,4);rivet(c,u-5,top+2);rivet(c,u+5,top+2);
    stroke(c,DARK,u,top+5,u,v,4);stroke(c,EDGE,u+1,top+5,u+1,v);
    ink(c,DARK,u-4,v-4,9,7);ink(c,WOOD,u-3,v-3,7,5);ink(c,WARM,u-2,v-3,5);
  }
}
/** Fixed physical reference: the same white edge at exact
 * upper collider height, hung on a real roof strap outside
 * its lane. The moving cage white stripe meets it only at
 * true crest, never from a separate countdown. */
function crestPin(c:CanvasRenderingContext2D,r:RoomDef):void{
  const tx=L.crest[0]-1,f=L.crest[2],x=px(tx+.5),top=px(12),v=px(f),end=px(L.crest[0]);
  if(at(r,tx,11)!=='#')return;
  for(let y=12;y<=f;y++)if(at(r,tx,y)!=='.')return;
  ink(c,DARK,x-7,top,15,6);ink(c,METAL,x-6,top+1,13,4);rivet(c,x-4,top+2);rivet(c,x+4,top+2);
  stroke(c,DARK,x,top+5,x,v,4);stroke(c,EDGE,x+1,top+5,x+1,v);
  for(let y=top+10;y<v-5;y+=13)ink(c,WARM,x+1,y,1,3);
  ink(c,DARK,x-4,v-4,end-x+4,8);ink(c,METAL,x-3,v-3,end-x+3,6);ink(c,PALE,x-2,v,end-x+2,2);ink(c,'#f0ddbd',x,v,end-x,1);
}
/** Literal grounded landing mark post; live actor supplies
 * white chalk mark and real earned stop latch. */
function markerStand(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [tx,y]=L.read,f=y+1;if(!ground(r,tx,tx,f,2))return;
  const x=px(tx+.5),v=px(f);post(c,x,v-30,v);ink(c,DARK,x-7,v-32,15,6);ink(c,METAL,x-6,v-31,13,4);
  rivet(c,x,v-24);ink(c,WARM,x-6,v-11,13,3);
}
/** Actual receiving shelf rests on genuine lower rock. Narrow
 * rear knees keep it visibly structural, preserve safe underpass. */
function shelfSupport(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bottom:number,d:1|-1):void{
  if(at(r,tx,top-1)!=='#'||at(r,tx,bottom)!=='#')return;
  for(let y=top;y<bottom;y++)if(at(r,tx,y)!=='.')return;
  const x=px(tx+.5),a=px(top),v=px(bottom);post(c,x,a,v);
  stroke(c,DARK,x,v-5,x+d*14,a+4,4);stroke(c,WARM,x,v-5,x+d*14,a+4,2);rivet(c,x,a+5);
}
/** Real dry catch prepared with a single woven edge on the
 * actual complete hard floor, no false floating platforms. */
function catchBed(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [a,b,f]=L.catch;
  if(r.rows[f]?.slice(a,b+1)!=='#'.repeat(b-a+1))return;
  const x=px(a),z=px(b+1),v=px(f),y=v-7;
  for(let u=x;u<z;u+=12){const w=Math.min(12,z-u);stroke(c,DARK,u,y,u+w-1,y+6,2);stroke(c,DARK,u+w-1,y,u,y+6,2);stroke(c,WARM,u,y,u+w-1,y+6);stroke(c,WOOD,u+w-1,y,u,y+6);}
  stroke(c,DARK,x,y,z-1,y,2);stroke(c,WARM,x,y,z-1,y);stroke(c,METAL,x,y+6,z-1,y+6);
}
function hangingTreads(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,fs:readonly number[],bed:number):void{
  for(const tx of [a,b]){
    if(at(r,tx,bed)!=='#'||at(r,tx,fs[0]!)!=='=')continue;
    let clear=true;for(let y=fs[0]!+1;y<bed;y++)if(!['.','='].includes(at(r,tx,y)??''))clear=false;
    if(!clear)continue;
    const u=px(tx+.5),top=px(fs[0]!)+4,v=px(bed);post(c,u,top,v);
    for(const f of fs)if(at(r,tx,f)==='='){ink(c,DARK,u-6,px(f)+3,13,5);ink(c,METAL,u-5,px(f)+4,11,3);rivet(c,u,px(f)+4);}
  }
  for(const f of fs)for(let x=a;x<=b;){
    if(at(r,x,f)!=='='){x++;continue;}const l=x;while(x<=b&&at(r,x,f)==='=')x++;
    anchoredTread(c,r,l,x-1,f);
  }
}
function sideCollar(c:CanvasRenderingContext2D,r:RoomDef,face:readonly[number,number,number],inward:1|-1):void{
  const [x,t,b]=face,f=b+1,u=px(x+(inward===-1?1:0)),a=inward===-1?u-32:u,v=px(t);
  if(at(r,x,t-1)!=='#'||!ground(r,Math.min(x,x+inward),Math.max(x,x+inward),f,1))return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.'||at(r,x+inward,y)!=='.')return;
  ink(c,DARK,a,v-2,32,5);ink(c,WOOD,a+1,v-1,30,3);ink(c,WARM,a+2,v-1,28);rivet(c,a+7,v);rivet(c,a+23,v);
  wear(c,r,Math.min(x,x+inward),Math.max(x,x+inward),f,true);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [tx,y] of L.measures)measureStand(c,r,tx,y+1);
  weightRack(c,r,L.pickup[0],L.pickup[1]+1);cageRail(c,r);crestPin(c,r);markerStand(c,r);catchBed(c,r);
  hangingTreads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads,L.catch[2]);
  anchoredTread(c,r,L.retry[0],L.retry[1],L.retry[2]);
  for(const tx of [L.retry[0],L.retry[1]])if(at(r,tx,L.retry[2])==='='&&at(r,tx,L.catch[2])==='#'&&at(r,tx,L.retry[2]+1)==='.')post(c,px(tx+.5),px(L.retry[2])+4,px(L.catch[2]));
  for(const [a,b,f] of [L.ledge,L.launch])for(const tx of [a,b])shelfSupport(c,r,tx,f+1,L.catch[2],tx===a?1:-1);
  sideCollar(c,r,L.east,-1);sideCollar(c,r,L.west,1);
  wear(c,r,29,58,28);wear(c,r,9,12,18);wear(c,r,8,28,11);
}
function pivotSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  sideCollar(c,r,L.pivot,1);
  hangingTreads(c,r,L.pivotShaft.span[0],L.pivotShaft.span[1],L.pivotShaft.treads,38);
  // Subtle genuine empty pan on the new dry shoulder: static,
  // no fabricated knock, no remote cage animation or timer.
  if(ground(r,7,9,11,3)){measureStand(c,r,8,11);coinMeasureFrame(c,px(8.5),px(11),0,true);}
}
function scaleSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  // New dry midpoint bay only, no existing native cage lane,
  // old pins, pans, rail phase or old seamed routes altered.
  anchoredTread(c,r,L.scaleLip[0],L.scaleLip[1],L.scaleLip[2]);
  sideCollar(c,r,L.scale,-1);
  wear(c,r,L.scaleBay[0],L.scaleBay[1],L.scaleBay[2]);
}
/** Exact authored independent reciprocal secret. Previous old
 * art remains prefix; no fake adjacent room, secret diagram or
 * global cue. Local moving cage and actual weight stay live. */
export function ruinsCoinArchitecture(room:RoomDef,coin:RoomDef|undefined,pivot:RoomDef|undefined,scale:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredRuinsCoin(room),oldPivot=room.id==='r_measure_pivot',oldScale=room.id==='k_scale';
  const pivotLinked=coinLinked(local?room:coin,oldPivot?room:pivot,'pivot'),scaleLinked=coinLinked(local?room:coin,oldScale?room:scale,'scale');
  if(local?!pivotLinked&&!scaleLinked:oldPivot?!pivotLinked:oldScale?!scaleLinked:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(oldPivot)pivotSide(c,room);else scaleSide(c,room);c.restore();
  };
}
