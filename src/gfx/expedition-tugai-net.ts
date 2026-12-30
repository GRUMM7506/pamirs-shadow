import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {TUGAI_NET_LAYOUT as N,isAuthoredTugaiNet} from '../world/net-route';
import {isAuthoredSpoor} from '../world/spoor-route';
import {isAuthoredWaves} from '../world/waves-route';
import {netLinked} from '../story/expedition-tugai-net-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#3d4739', BARK='#655b42', WOOD='#89734d', EDGE='#ac9467',
  ROPE='#9f8d64', PALE='#cab582', OLIVE='#596e4e', REED='#78805b', WET='#527566';
const p=(x:number)=>Math.round(x*TILE);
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
function lash(c:CanvasRenderingContext2D,u:number,y:number,w=9):void{
  ink(c,DARK,u-Math.floor(w/2)-1,y,w+2,5);ink(c,ROPE,u-Math.floor(w/2),y+1,w,3);
  stroke(c,PALE,u-3,y+1,u+3,y+3);stroke(c,BARK,u+3,y+1,u-3,y+3);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,BARK,u-6,v-3,13,3);ink(c,EDGE,u-5,v-3,11);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  // Split bark, taper and irregular grain make actual timber staves
  // rather than anonymous rectangles, rooted at the real floor.
  ink(c,DARK,u-4,y+3,9,v-y-3);ink(c,BARK,u-3,y+1,7,v-y-4);
  ink(c,WOOD,u-2,y+1,3,v-y-5);ink(c,EDGE,u-2,y+4,1,v-y-9);
  ink(c,BARK,u-1,y,4,3);ink(c,DARK,u+3,y+9,2,7);
  for(let q=y+16;q<v-8;q+=21){ink(c,DARK,u+1,q,2,3);ink(c,WOOD,u-1,q+1,2,4);}
  foot(c,u,v);
}
function dryBank(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)){
    const u=p(x),v=p(f);ink(c,'#5e5740',u+2,v-2,12,2);ink(c,EDGE,u+2+Math.floor(hash2(x,f,187)*5),v-2,5);
    if(hash2(x,f,81)>.8){
      for(let k=0;k<3;k++)stroke(c,k===1?REED:OLIVE,u+6+k,v-2,u+3+k*4,v-5-Math.floor(hash2(x,k,187)*8));
    }
  }
}
function wetReed(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number):void{
  if(at(r,x,y)!=='~'||at(r,x,y+1)!=='#')return;
  const u=p(x+.5),v=p(y+1);
  ink(c,WET,u-6,v-3,13,3);
  for(let k=0;k<5;k++){
    const a=u-5+k*3,h=12+Math.floor(hash2(x,k,187)*13);
    stroke(c,k%2?WET:OLIVE,u,v,a,v-h);
    if(k%2===0)ink(c,REED,a-1,v-h-2,3,4);
  }
}
function dryReeds(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=p(x+.5),v=p(f);
  for(let k=0;k<7;k++){
    const a=u-12+k*4,h=12+Math.floor(hash2(x,k,81)*15);
    stroke(c,k%2?OLIVE:REED,u+k-3,v-1,a,v-h);if(k%3===0)ink(c,WOOD,a-1,v-h-2,3,4);
  }
  ink(c,DARK,u-12,v-2,25,2);
}
/** Actual one-way timber lip, fixed into a real side wall or a small
 * footing directly below. No decorative beam crosses an open gap. */
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const y=p(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=p(x+(d===1?1:0));
    if(at(r,x+d,f)==='#'){
      const bottom=y+(at(r,x+d,f+1)==='#'?24:13);
      ink(c,DARK,u+(d<0?-3:0),y+4,3,bottom-y);
      stroke(c,DARK,u+d,bottom,u-d*18,y+5,4);stroke(c,WOOD,u+d,bottom,u-d*18,y+5,2);
      stroke(c,EDGE,u,bottom-1,u-d*18,y+5);lash(c,u-d*5,y+4,7);
    }else{
      let f2=f+1;while(f2<=f+4&&at(r,x,f2)==='.')f2++;
      if(f2<=f+4&&at(r,x,f2)==='#')post(c,p(x+.5),y+4,p(f2));
    }
  }
}
/** A full drying scaffold above the genuine gap. Only vertical rigging
 * touches the loose-knot mounts; no static beam lies along the actual
 * dynamic contact plane and no dormant knot becomes a fake platform. */
function knotRig(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [cl,ct,ch]=N.partition,left=58,right=82,middle=Math.floor((cl+ch)/2),f=10,h=3;
  if(!ground(r,left,left,f,3)||!ground(r,right,right,f,3)||!ground(r,middle,middle,ct,3))return;
  for(const [x,b] of [[left,f],[middle,ct],[right,f]] as const){
    for(let y=h;y<b;y++)if(at(r,x,y)!=='.')return;
  }
  for(const [l,z,k] of N.knots)for(let x=l;x<=z;x++)if(at(r,x,k)!=='.')return;
  const l=p(left+.5),u=p(middle+.5),b=p(right+.5),top=p(h);
  for(const [x,y] of [[l,p(f)],[u,p(ct)],[b,p(f)]] as const){
    post(c,x,top,y);lash(c,x,top+4);lash(c,x,top+16);
  }
  // A narrow guy rope, slanted between the real timber heads. It is
  // far above the native contact floors and isn't a straight plank.
  const support=(x:number)=>top+6+Math.round(9*Math.abs(x-u)/Math.max(u-l,b-u));
  for(const [a,z] of [[l,u],[u,b]] as const){
    stroke(c,DARK,a,support(a),z,support(z),3);stroke(c,ROPE,a,support(a),z,support(z),1);
  }
  // Fine vertical ropes terminate at the ends of each real knot.
  for(const [a,z,k] of N.knots)for(const x of [p(a)+2,p(z+1)-3]){
    const y=support(x),end=p(k)+3;
    stroke(c,DARK,x,y,x,end,2);stroke(c,ROPE,x,y,x,end);
    lash(c,x,y+3,5);lash(c,x,end-2,5);
  }
  // Low physical braces on the dry banks; no rig extends through
  // the neighbouring mask. The central mast is on the real post.
  stroke(c,DARK,l,p(f)-31,l-20,p(f)-4,4);stroke(c,WOOD,l,p(f)-31,l-20,p(f)-4,2);
  stroke(c,DARK,b,p(f)-31,b+20,p(f)-4,4);stroke(c,WOOD,b,p(f)-31,b+20,p(f)-4,2);
  // Narrow inclined draw-lines lead to the two actual endpoint
  // winches, both working the single left catch. Never a second mesh.
  const [fx,fy]=N.finish,[cx,cy]=N.control;
  if(ground(r,fx-2,fx+2,fy+1,4)){
    const a=p(fx+.5)+32,t=p(6);stroke(c,DARK,a,t,l,support(l),3);stroke(c,ROPE,a,t,l,support(l));
  }
  if(ground(r,cx-1,cx+1,cy+1,3)){
    const a=p(cx+.5)-12,t=p(cy+1)-32;stroke(c,DARK,a,t,b,support(b),3);stroke(c,ROPE,a,t,b,support(b));
  }
}
/** Native lower catch beds: woven hammocks are draped on hard f16
 * shelves, their edge ropes fixed into the real adjacent banks and
 * stone partition. The middle of the cloth touches the actual floor. */
function hammock(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(!ground(r,l,h,f,1)||at(r,l-1,f-1)!=='#'||at(r,h+1,f-1)!=='#')return;
  const a=p(l),b=p(h+1),u=Math.round((a+b)/2),v=p(f),n=b-a;
  const hem=(x:number)=>v-2-Math.round(8*Math.abs(x-u)/(n/2));
  const verge=(x:number)=>Math.min(v-1,hem(x)+3);
  for(let x=a+1;x<b-1;x++){
    const y=hem(x),bottom=verge(x);ink(c,DARK,x,y,1,bottom-y+1);ink(c,x%4===0?ROPE:WOOD,x,y,1,1);
    if(x%4===0)ink(c,OLIVE,x,y+1,1,bottom-y);
    // A shallow woven lower mat reads as catch cloth on stone.
    if(bottom<v-1)stroke(c,BARK,x,bottom,x,v-1);
  }
  for(let x=a+7;x<b-6;x+=8){
    stroke(c,REED,x,hem(x)+1,Math.min(b-2,x+4),v-1);
    stroke(c,ROPE,x,hem(x)+1,Math.max(a+1,x-4),v-1);
  }
  for(const [x,d] of [[a,-1],[b,1]] as const){
    ink(c,DARK,x+(d<0?-3:0),v-13,3,11);lash(c,x+d,v-12,5);
    stroke(c,ROPE,x+d,v-12,x-d*9,hem(x-d*9),2);
  }
}
/** Left receiver's genuine dry lifting frame. The moving mesh does
 * not live in cached art or a neighbor preview. */
function catchRig(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=N.finish,f=y+1,top=6,u=p(x+.5),v=p(f),t=p(top);
  if(!ground(r,x-2,x+2,f,4))return;
  for(const d of [-1,1]){
    const z=u+d*32;post(c,z,t-3,v);lash(c,z,t+2);
    stroke(c,DARK,z,v-24,z-d*13,v-4,4);stroke(c,WOOD,z,v-24,z-d*13,v-4,2);
  }
  ink(c,DARK,u-35,t-3,71,7);ink(c,BARK,u-34,t-2,69,5);ink(c,EDGE,u-33,t-2,67);
  for(const d of [-1,1])lash(c,u+d*25,t,7);
  // Dull wooden handwheel on a rooted side stand, visually tied to
  // the ordinary endpoint. It is not a chest, gate or item.
  const z=u+30;post(c,z,v-23,v);ink(c,DARK,z-8,v-23,17,13);ink(c,WOOD,z-6,v-22,13,11);
  stroke(c,DARK,z-4,v-20,z+4,v-13,2);stroke(c,EDGE,z-4,v-20,z+4,v-13);
}
function controlRig(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=N.control,f=y+1,u=p(x+.5),v=p(f);
  if(!ground(r,x-1,x+1,f,3))return;
  post(c,u-12,v-31,v);post(c,u+12,v-31,v);
  ink(c,DARK,u-16,v-34,33,6);ink(c,BARK,u-15,v-33,31,4);ink(c,EDGE,u-14,v-32,29);
  for(let i=0;i<4;i++){
    const q=u-9+i*6;stroke(c,ROPE,q,v-28,q+1,v-14);stroke(c,DARK,q+1,v-27,q+2,v-15);
  }
  ink(c,DARK,u-9,v-14,19,8);ink(c,WOOD,u-8,v-13,17,6);lash(c,u,v-12,9);
}
function foldedNets(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=p(x+.5),v=p(f);
  for(const d of [-1,1])post(c,u+d*13,v-27,v);
  ink(c,DARK,u-18,v-28,37,5);ink(c,WOOD,u-17,v-27,35,3);ink(c,EDGE,u-16,v-27,33);
  for(let i=0;i<7;i++){
    const q=u-13+i*4;stroke(c,ROPE,q,v-22,u-7+i*2,v-8);stroke(c,OLIVE,u+13-i*4,v-22,u+7-i*2,v-8);
  }
  ink(c,DARK,u-14,v-9,29,4);ink(c,ROPE,u-13,v-8,27,2);
  // A rolled rather than rectangular object, rooted in the drying rack.
  lash(c,u,v-9,7);
}
/** Compact repair niche: low workbench, wound hemp spool and the
 * actual note's grounded narrow holder. The old Cotton stone is not
 * advertised, and there is no second interactive reward object. */
function repairNiche(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,,h,b]=N.repair,f=b+1,[nx,ny]=N.repairNote;
  if(!ground(r,l,h,f,2))return;
  dryBank(c,r,l,h,f);foldedNets(c,r,h-2,f);
  // A small low bench against the actual dry floor. Leave x35 note
  // clear of the coils and of the normal character collision space.
  const u=p(l+1.5),v=p(f);
  for(const d of [-1,1])post(c,u+d*12,v-18,v);
  ink(c,DARK,u-17,v-20,35,5);ink(c,BARK,u-16,v-19,33,3);ink(c,EDGE,u-15,v-19,31);
  for(const [dx,rad] of [[-6,6],[7,5]] as const){
    const x=u+dx,y=v-20-rad;
    for(let k=-rad;k<=rad;k++){const w=Math.floor(Math.sqrt(rad*rad-k*k));ink(c,DARK,x-w,y+k,2*w+1);if(w>1)ink(c,ROPE,x-w+1,y+k,2*w-1);}
    ink(c,DARK,x-2,y-2,5,5);ink(c,WOOD,x-1,y-1,3,3);
  }
  const sx=p(nx+.5);
  if(r.ents?.some(e=>e.type==='sign'&&e.x===nx&&e.y===ny)){
    post(c,sx,v-28,v);ink(c,DARK,sx-10,v-28,21,11);ink(c,WOOD,sx-9,v-27,19,9);
    ink(c,EDGE,sx-8,v-27,17);lash(c,sx,v-19,7);
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [l,h,f] of N.banks)dryBank(c,r,l,h,f);
  dryReeds(c,r,34,10);foldedNets(c,r,38,10);dryReeds(c,r,97,10);foldedNets(c,r,94,10);dryReeds(c,r,114,10);
  knotRig(c,r);catchRig(c,r);controlRig(c,r);repairNiche(c,r);
  for(const [l,h,f] of N.hammock)hammock(c,r,l,h,f);
  for(const [l,h,f] of N.recovery)tread(c,r,l,h,f);
  for(const s of [N.rightShaft,N.leftShaft]){
    const [l,h]=s.span;for(const f of s.treads)for(let x=l;x<=h;){
      if(at(r,x,f)!=='='){x++;continue;}
      const a=x;while(x<=h&&at(r,x,f)==='=')x++;
      tread(c,r,a,x-1,f);
    }
  }
  // No fake wet areas: real shallows, if any exist in the final
  // gallery, are rooted reed silhouettes only on actual wet bedrock.
  for(let y=0;y<r.rows.length-1;y++)for(let x=1;x<r.rows[y]!.length-1;x++)if(at(r,x,y)==='~'&&hash2(x,y,187)>.78)wetReed(c,r,x,y);
}
function spoorTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=N.spoor;
  dryBank(c,r,x,15,b+1);
  if(at(r,x,t-1)==='#'&&at(r,x,t)==='.'&&ground(r,x,x+1,b+1,2)){
    ink(c,DARK,p(x),p(t),16,6);ink(c,BARK,p(x)+1,p(t)+1,14,4);lash(c,p(x)+7,p(t)+2,5);
  }
  dryReeds(c,r,5,b+1);foldedNets(c,r,10,b+1);
}
function wavesTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [l,h,f] of N.wavesSteps){
    if(r.rows[f]?.slice(l,h+1)==='='.repeat(h-l+1))tread(c,r,l,h,f);
    else dryBank(c,r,l,h,f);
  }
  // Newly built dry wood near the roof only, nowhere near the old
  // waves arena, water underpass or old gong.
  const [l,h,f]=N.waves;
  for(const x of [l-1,h+1])if(at(r,x,f)==='#'&&at(r,x,f+1)==='.'){
    ink(c,DARK,p(x)+3,p(f+1),10,5);ink(c,WOOD,p(x)+4,p(f+1)+1,8,3);
  }
}
/** Two actual reciprocal links. Old neighbor painters are exact
 * prefixes; no cached active knot, mesh state or future Cotton exit. */
export function tugaiNetArchitecture(room:RoomDef,net:RoomDef|undefined,neighbors:{spoor?:RoomDef;waves?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredTugaiNet(room),sourceS=isAuthoredSpoor(room),sourceW=isAuthoredWaves(room);
  const linkedS=netLinked(local?room:net,sourceS?room:neighbors.spoor,'spoor');
  const linkedW=netLinked(local?room:net,sourceW?room:neighbors.waves,'waves');
  if(!(local&&(linkedS||linkedW)||sourceS&&linkedS||sourceW&&linkedW))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(sourceS)spoorTrim(c,room);else wavesTrim(c,room);c.restore();
  };
}
