import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_COPPER_LAYOUT as L,isAuthoredPamirCopper} from '../world/copper-route';
import {copperLinked} from '../story/expedition-copper-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Painter=(c:C,lights:SceneGlow[])=>void;
const DARK='#303542', IRON='#4b606f', EDGE='#8fabb8', SNOW='#d4e1e4', WOOD='#6a555b', COPPER='#a77659', HEMP='#a69b91';
const px=(v:number)=>Math.round(v*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function rock(r:RoomDef,x:number,y:number):boolean{return ['#','I'].includes(at(r,x,y)??'');}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
  for(let x=a;x<=b;x++){
    if(!rock(r,x,f))return false;
    for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;
  }return true;
}
function bolt(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,SNOW,x,y-1,1);
}
function foot(c:C,x:number,v:number):void{
  ink(c,DARK,x-7,v-4,15,4);ink(c,IRON,x-6,v-3,13,3);ink(c,EDGE,x-5,v-3,11);
}
function post(c:C,x:number,y:number,v:number):void{
  if(v-y<7)return;
  ink(c,DARK,x-4,y,9,v-y);ink(c,WOOD,x-3,y+1,7,v-y-3);
  ink(c,HEMP,x-2,y+3,1,v-y-6);
  for(let j=y+10;j<v-7;j+=15){ink(c,DARK,x-5,j,11,4);bolt(c,x,j+1);}
  foot(c,x,v);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  for(const [x,d] of [[a,-1],[b,1]] as const){
    const u=px(x+(d>0?1:0)),v=px(f);
    if(rock(r,x+d,f)&&rock(r,x+d,f+1)&&at(r,x,f+1)==='.'){
      stroke(c,DARK,u,v+23,u-d*15,v+5,4);stroke(c,IRON,u,v+22,u-d*15,v+6,2);
      stroke(c,EDGE,u,v+22,u-d*15,v+6);bolt(c,u-d*4,v+7);
    }else{
      let y=f+1;while(y<=f+4&&at(r,x,y)==='.')y++;
      if(y<=f+4&&rock(r,x,y))post(c,px(x+.5),v+4,px(y));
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
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,209)>.52){
    const u=px(x),v=px(f);ink(c,DARK,u+2,v-2,12,2);ink(c,IRON,u+3,v-2,10);
    if(hash2(x,f,90)>.65)ink(c,SNOW,u+5,v-3,5);
  }
}
/** Only a real native Anchor and real unobstructed suspension to
 * existing roof. The actual anchor sprite/rope/aim remain native;
 * this decorative chain terminates on its physical upper bolt. */
function ringMount(c:C,r:RoomDef,x:number,y:number,roof:number):void{
  if(!rock(r,x,roof)||roof>=y||r.ents?.filter(e=>e.type==='anchor'&&e.x===x&&e.y===y).length!==1)return;
  for(let j=roof+1;j<=y;j++)if(at(r,x,j)!=='.')return;
  const u=px(x+.5),a=px(roof+1),v=px(y+.5)-4;
  if(v-a<8)return;
  ink(c,DARK,u-9,a,19,6);ink(c,IRON,u-8,a+1,17,4);ink(c,EDGE,u-7,a+1,15);
  bolt(c,u-5,a+3);bolt(c,u+5,a+3);
  stroke(c,DARK,u,a+5,u,v,4);
  for(let j=a+7;j<v-3;j+=6){ink(c,IRON,u-1,j,3,4);ink(c,EDGE,u-2,j+1,1,3);ink(c,SNOW,u,j,1);}
  ink(c,DARK,u-3,v-4,7,5);ink(c,COPPER,u-2,v-3,5,3);
}
/** Real grounded pivot and frost backing, live signed wind supplies
 * moving blade and the frost strip on top. No directional duplicate. */
function vaneStand(c:C,r:RoomDef):void{
  const [x,y]=L.control,f=y+1;
  if(!dry(r,x-1,x+1,f,4))return;
  const u=px(x+.5),v=px(f);
  post(c,u,v-40,v);
  for(const d of [-1,1]){
    stroke(c,DARK,u,v-20,u+d*17,v-4,4);stroke(c,WOOD,u,v-20,u+d*17,v-4,2);
    foot(c,u+d*17,v);
  }
  ink(c,DARK,u-4,v-45,9,8);ink(c,IRON,u-3,v-44,7,6);
  ink(c,COPPER,u-2,v-44,5,1);bolt(c,u,v-40);
}
/** Anchored low snow-worn safety edge, not a second route or a
 * fake ring. Actual far and near banks remain true stone. */
function stake(c:C,r:RoomDef,x:number,f:number):void{
  if(!dry(r,x,x,f,2))return;
  const u=px(x+.5),v=px(f);
  post(c,u,v-17,v);ink(c,DARK,u-5,v-19,11,5);ink(c,IRON,u-4,v-18,9,3);
  ink(c,SNOW,u-4,v-18,8,1);
}
function catchBed(c:C,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)){
    const u=px(x),v=px(f);ink(c,DARK,u,v-4,16,4);
    for(const d of [0,8]){
      stroke(c,WOOD,u+d,v-4,u+d+6,v-1);stroke(c,HEMP,u+d+6,v-4,u+d,v-1);
    }
  }
}
/** Compact distant dome silhouette inside a genuinely clear high
 * vista. No outline stretches into solid rock or a secret passage. */
function dome(c:C,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,4))return;
  const l=px(a),z=px(b+1),v=px(f),w=z-l;
  const base=v-13;
  for(let u=0;u<w;u++){
    const t=u/w;
    const h=Math.max(5,Math.round(13+12*Math.sin(t*13)+10*Math.sin(t*27+1)));
    ink(c,'#647b88',l+u,base-h,1,h);
    if(u%3===0)ink(c,'#a2b6bd',l+u,base-h,1,2);
  }
  const x=l+Math.round(.65*w),y=base-15;
  // Low rounded observatory cap at a physically distant ridge.
  for(let j=0;j<13;j++){
    const k=Math.round(Math.sqrt(Math.max(0,1-((12-j)/13)**2))*13);
    ink(c,'#5a707e',x-k,y+j,2*k+1);
    ink(c,'#afbec4',x-k,y+j,1);
  }
  ink(c,'#5b6d7a',x-14,y+13,29,7);ink(c,'#b6c6ca',x-14,y+13,29,1);
  ink(c,'#4b6270',x+2,y+15,3,4);
  // Low backed viewing rail visibly rooted to the actual ledge.
  for(const u of [l+7,z-7])post(c,u,v-16,v);
  ink(c,DARK,l+7,v-15,w-14,4);ink(c,HEMP,l+8,v-14,w-16,1);
}
function collar(c:C,r:RoomDef,a:number,b:number,y:number,d:1|-1):void{
  if(r.rows[y]?.slice(a,b+1)!=='.'.repeat(b-a+1))return;
  const v=px(y+(d<0?1:0));
  for(const [x,k] of [[a,-1],[b,1]] as const){
    if(!rock(r,x+k,y))continue;
    const u=px(x+(k>0?1:0)),z=u+(k>0?-5:0);
    ink(c,DARK,z,v+(d<0?-7:0),5,7);ink(c,IRON,z+1,v+(d<0?-6:1),3,4);bolt(c,u-k*2,v+d*3);
  }
}
function native(c:C,r:RoomDef):void{
  runs(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  // Seek only the first actual supporting roof above the authored
  // ring. Native anchor, not the art, defines the exact target.
  const [x,y]=L.ring;let roof=y-1;
  while(roof>=0&&at(r,x,roof)==='.')roof--;
  if(roof>=0)ringMount(c,r,x,y,roof);
  vaneStand(c,r);
  stake(c,r,L.launch[1],L.launch[2]);stake(c,r,L.ledge[0],L.ledge[2]);
  wear(c,r,L.launch[0],L.launch[1],L.launch[2]);wear(c,r,L.ledge[0],L.ledge[1],L.ledge[2]);
  catchBed(c,r,L.catch[0],L.catch[1],L.catch[2]);
  for(const [a,b,f] of [L.leftRecovery,L.rightRecovery])tread(c,r,a,b,f);
  dome(c,r,4,12,11);
  collar(c,r,L.roof[0],L.roof[1],L.roof[2],1);
  collar(c,r,L.bottom[0],L.bottom[1],L.bottom[2],-1);
}
function oldShutter(c:C,r:RoomDef):void{
  collar(c,r,L.shutter[0],L.shutter[1],L.shutter[2],-1);
  runs(c,r,L.shutter[0],L.shutter[1],L.shutterTreads);
}
function oldVane(c:C,r:RoomDef):void{
  collar(c,r,L.vane[0],L.vane[1],L.vane[2],1);
  runs(c,r,L.vane[0],L.vane[1],L.vaneTreads);
}
export function pamirCopperArchitecture(room:RoomDef,copper:RoomDef|undefined,shutter:RoomDef|undefined,vane:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirCopper(room),oldS=room.id==='p_star_shutter',oldV=room.id==='p_return_vane';
  const s=copperLinked(local?room:copper,oldS?room:shutter,'shutter'),v=copperLinked(local?room:copper,oldV?room:vane,'vane');
  if(local?!s&&!v:oldS?!s:oldV?!v:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(oldS)oldShutter(c,room);else oldVane(c,room);c.restore();
  };
}
