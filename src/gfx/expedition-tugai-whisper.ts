import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {TUGAI_WHISPER_LAYOUT as L,isAuthoredTugaiWhisper} from '../world/whisper-route';
import {whisperLinked} from '../story/expedition-whisper-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Painter=(c:C,lights:SceneGlow[])=>void;
const SHADE='#3b4e3c', BARK='#685a43', WOOD='#887750', EDGE='#baa276', REED='#7c8c58', LEAF='#608253', ROPE='#b4a075', WET='#507b6c', ALGAE='#75967d';
const px=(v:number)=>Math.round(v*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
  for(let x=a;x<=b;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;
  }return true;
}
function tie(c:C,x:number,y:number):void{
  ink(c,SHADE,x-5,y-2,11,5);ink(c,ROPE,x-4,y-1,9,3);
  stroke(c,EDGE,x-3,y-1,x+3,y+1);stroke(c,BARK,x+3,y-1,x-2,y+1);
}
function foot(c:C,x:number,v:number):void{
  ink(c,SHADE,x-6,v-4,13,4);ink(c,BARK,x-5,v-3,11,3);ink(c,EDGE,x-4,v-3,9);
}
function post(c:C,x:number,y:number,v:number,wet=false):void{
  if(v-y<7)return;
  ink(c,SHADE,x-4,y,9,v-y);ink(c,wet?WET:BARK,x-3,y+1,7,v-y-3);
  ink(c,wet?ALGAE:WOOD,x-2,y+3,2,v-y-6);
  for(let j=y+13;j<v-6;j+=18)tie(c,x,j);
  foot(c,x,v);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  for(const [x,d] of [[a,-1],[b,1]] as const){
    const u=px(x+(d>0?1:0)),v=px(f);
    if(at(r,x+d,f)==='#'&&at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.'){
      stroke(c,SHADE,u,v+23,u-d*15,v+5,4);stroke(c,BARK,u,v+22,u-d*15,v+6,2);
      stroke(c,EDGE,u,v+22,u-d*15,v+6);tie(c,u-d*3,v+7);
    }else{
      let y=f+1;while(y<=f+4&&at(r,x,y)==='.')y++;
      if(y<=f+4&&at(r,x,y)==='#')post(c,px(x+.5),v+4,px(y));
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
function dryBank(c:C,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)){
    const u=px(x),v=px(f);
    ink(c,SHADE,u+1,v-2,14,2);ink(c,WOOD,u+3,v-2,10);
    if(hash2(x,f,211)>.78)for(let j=0;j<3;j++)
      stroke(c,j===1?REED:LEAF,u+6+j,v-2,u+3+j*4,v-6-Math.round(5*hash2(x,j,211)));
  }
}
/** Rooted fan of old driftwood, precisely at actual quiet footing.
 * The dynamic transverse stem shares this real root; other small
 * grounded reeds stay different, no collectible/false platform. */
function root(c:C,r:RoomDef):void{
  const [tx,ty]=L.root,f=ty+1;
  if(!dry(r,tx-2,tx+2,f,2))return;
  const u=px(tx+.5),v=px(f);
  for(const [dx,h] of [[-27,11],[-15,16],[12,13],[25,9]] as const){
    stroke(c,SHADE,u,v-14,u+dx,v-2,6);
    stroke(c,BARK,u,v-14,u+dx,v-2,4);
    stroke(c,WOOD,u-1,v-h,u+dx,v-3,2);
  }
  ink(c,SHADE,u-7,v-21,15,21);ink(c,BARK,u-6,v-19,13,18);
  ink(c,WOOD,u-4,v-17,3,14);
  for(const [dx,h] of [[-32,13],[28,16],[34,12]] as const){
    const x=u+dx;
    stroke(c,SHADE,x,v,x-3,v-h,3);stroke(c,REED,x,v-1,x-3,v-h);
    stroke(c,LEAF,x-2,v-h+6,x+5,v-h+1,2);
  }
}
/** Native bridge really rests on side piles (air and wet segments
 * remain raw, visible water) and the solid central root block.
 * Decorative timber never pretends to be collision or oxygen. */
function bridge(c:C,r:RoomDef):void{
  const [a,b,f]=L.overhead;
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  const u=px(a),v=px(f),w=px(b-a+1);
  ink(c,SHADE,u,v+3,w,5);ink(c,BARK,u+1,v+4,w-2,3);ink(c,EDGE,u+2,v+4,w-4);
  for(const x of [a,b]){
    // Let timber descend only through actual empty/wet space
    // until real solid bank or pool bed. It is a rear support.
    let end=f+1;while(end<17&&['.','~'].includes(at(r,x,end)??''))end++;
    if(at(r,x,end)==='#')post(c,px(x+.5),v+5,px(end),true);
  }
  for(let x=L.partition[0];x<=L.partition[2];x++)if(at(r,x,f+1)==='#')tie(c,px(x+.5),v+5);
}
function waterRoots(c:C,r:RoomDef):void{
  const [a,t,b,z]=L.water;
  // Existing actual pool bed, no artificial water/oxygen fill.
  for(let x=a;x<=b;x++)if(at(r,x,z)==='~'&&at(r,x,z+1)==='#'){
    const u=px(x),v=px(z+1);
    ink(c,SHADE,u+2,v-3,12,3);ink(c,WET,u+3,v-2,10);
    if(hash2(x,z,211)>.6)ink(c,ALGAE,u+6,v-4,3,2);
  }
  const [l,top,h,bottom]=L.partition;
  // Root weave hugs real stone side and underside, leaves the
  // authentic lower water gap uncovered; no silhouette hides passage.
  for(const [x,d] of [[l,-1],[h,1]] as const)for(let j=top;j<=bottom;j++){
    if(at(r,x,j)!=='#'||!['.','~'].includes(at(r,x+d,j)??''))continue;
    const u=px(x+(d>0?1:0)),v=px(j),a=u+(d>0?0:-4);
    ink(c,SHADE,a,v+1,4,14);ink(c,j<t?BARK:WET,a+1,v+2,2,11);
  }
  for(let x=l;x<=h;x++)if(at(r,x,bottom)==='#'&&at(r,x,bottom+1)==='~'){
    const u=px(x),v=px(bottom+1);
    ink(c,SHADE,u+1,v,14,3);ink(c,WET,u+2,v,12,1);
    if(hash2(x,bottom,210)>.45)ink(c,ALGAE,u+6,v+2,4,1);
  }
}
function side(c:C,r:RoomDef,face:readonly[number,number,number],inward:1|-1):void{
  const [x,t,b]=face;
  if(!dry(r,x,x,b+1)||at(r,x,t-1)!=='#')return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.'||at(r,x+inward,y)!=='.')return;
  const u=px(x+(inward<0?1:0)),v=px(t),l=inward>0?u:u-24;
  ink(c,SHADE,l,v-2,24,6);ink(c,BARK,l+1,v-1,22,4);ink(c,EDGE,l+2,v-1,20);
  tie(c,l+6,v+1);tie(c,l+17,v+1);
}
function hatch(c:C,r:RoomDef,a:number,b:number,y:number,d:1|-1):void{
  if(r.rows[y]?.slice(a,b+1)!=='.'.repeat(b-a+1))return;
  const v=px(y+(d<0?1:0));
  for(const [x,k] of [[a,-1],[b,1]] as const){
    if(at(r,x+k,y)!=='#')continue;
    const u=px(x+(k>0?1:0)),z=u+(k>0?-5:0);
    ink(c,SHADE,z,v+(d<0?-7:0),5,7);ink(c,BARK,z+1,v+(d<0?-6:1),3,4);tie(c,u-k*2,v+d*3);
  }
}
function native(c:C,r:RoomDef):void{
  root(c,r);bridge(c,r);waterRoots(c,r);
  runs(c,r,L.shaft[0],L.shaft[1],L.shaftTreads);
  for(const [a,b,f] of [L.nearStep,L.farStep])tread(c,r,a,b,f);
  dryBank(c,r,1,32,11);dryBank(c,r,L.farBank[0],L.farBank[1],L.farBank[2]);
  side(c,r,L.west,1);
  hatch(c,r,L.roof[0],L.roof[1],L.roof[2],1);
  hatch(c,r,L.bottom[0],L.bottom[1],L.bottom[2],-1);
}
function reedSide(c:C,r:RoomDef):void{side(c,r,L.reed,-1);}
function campSide(c:C,r:RoomDef):void{
  hatch(c,r,L.camp[0],L.camp[1],L.camp[2],-1);
  runs(c,r,L.camp[0],L.camp[1],L.campTreads);
}
function swampSide(c:C,r:RoomDef):void{
  hatch(c,r,L.swamp[0],L.swamp[1],L.swamp[2],1);
  runs(c,r,L.swamp[0],L.swamp[1],L.swampTreads);
}
export function tugaiWhisperArchitecture(room:RoomDef,whisper:RoomDef|undefined,reeds:RoomDef|undefined,swamp:RoomDef|undefined,camp:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredTugaiWhisper(room),oldR=room.id==='t_reeds',oldS=room.id==='t_swamp',oldC=room.id==='t_camp';
  const r=whisperLinked(local?room:whisper,oldR?room:reeds,'reeds'),s=whisperLinked(local?room:whisper,oldS?room:swamp,'swamp'),p=whisperLinked(local?room:whisper,oldC?room:camp,'camp');
  if(local?!r&&!s&&!p:oldR?!r:oldS?!s:oldC?!p:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(oldR)reedSide(c,room);else if(oldS)swampSide(c,room);else campSide(c,room);c.restore();
  };
}
